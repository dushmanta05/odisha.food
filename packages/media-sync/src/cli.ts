#!/usr/bin/env node
import { setTimeout as sleep } from 'node:timers/promises';
import { loadConfig } from './config';
import { PocketBaseSource } from './pocketbase';
import { createS3Storage } from './storage';
import { syncMedia } from './sync';

const HELP = `pb-media-sync — sync PocketBase uploads to S3-compatible storage (R2, S3, B2, MinIO)

Usage:
  pb-media-sync [sync|reconcile|watch] [options]

Commands:
  sync        Upload new/changed files and variants; unchanged files are skipped by hash.
  reconcile   Like sync, and also verify every manifest object exists remotely, repairing gaps.
  watch       Run sync immediately, then repeat every MEDIA_WATCH_INTERVAL seconds (default 60).

Options:
  --dry-run      Report what would change without uploading or writing the manifest.
  --prune        Delete bucket objects that are not part of the generated manifest.
  --allow-empty  Allow replacing a non-empty manifest when the source returns zero assets.
  -h, --help     Show this help.

Environment:
  CMS_URL, PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD
  R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY
  R2_REGION (default auto), R2_FORCE_PATH_STYLE (default true)
  MEDIA_MANIFEST (default apps/web/src/data/media-manifest.json)
  MEDIA_VARIANT_WIDTHS (default 400,800,1200,1600)
  MEDIA_VARIANT_FORMATS (default avif,webp)
  MEDIA_WATCH_INTERVAL (seconds, default 60)`;

async function main(): Promise<void> {
	const args = process.argv.slice(2);
	if (args.includes('--help') || args.includes('-h') || args[0] === 'help') {
		console.log(HELP);
		return;
	}

	const first = args[0];
	const command = first && !first.startsWith('-') ? first : 'sync';
	if (!['sync', 'reconcile', 'watch'].includes(command)) {
		throw new Error(`Unknown command "${command}". Run with --help for usage.`);
	}

	const flags = new Set(args.filter((arg) => arg.startsWith('--')));
	const knownFlags = new Set(['--dry-run', '--prune', '--allow-empty']);
	for (const flag of flags) {
		if (!knownFlags.has(flag))
			throw new Error(`Unknown option "${flag}". Run with --help for usage.`);
	}

	const config = loadConfig(process.env);
	const source = new PocketBaseSource({
		cmsUrl: config.cmsUrl,
		email: config.email,
		password: config.password
	});
	const storage = createS3Storage({
		endpoint: config.endpoint,
		bucket: config.bucket,
		region: config.region,
		accessKeyId: config.accessKeyId,
		secretAccessKey: config.secretAccessKey,
		forcePathStyle: config.forcePathStyle
	});
	const dryRun = flags.has('--dry-run');
	const prune = flags.has('--prune');
	const allowEmpty = flags.has('--allow-empty');

	async function run(mode: 'sync' | 'reconcile'): Promise<boolean> {
		try {
			const result = await syncMedia({
				source,
				storage,
				manifestPath: config.manifestPath,
				widths: config.widths,
				formats: config.formats,
				mode,
				dryRun,
				prune,
				allowEmpty,
				logger: (message) => console.log(`[pb-media-sync] ${message}`)
			});
			const suffix = result.dryRun ? ' (dry-run, manifest not written)' : '';
			console.log(
				`[pb-media-sync] ${mode}: ${result.assets} source assets, ${result.uploaded.length} uploaded, ${result.skipped.length} unchanged, ${result.deleted.length} deleted${suffix}`
			);
			return true;
		} catch (error) {
			console.error(
				`[pb-media-sync] ${mode} failed: ${error instanceof Error ? error.message : String(error)}`
			);
			return false;
		}
	}

	if (command === 'watch') {
		const controller = new AbortController();
		process.once('SIGINT', () => controller.abort());
		process.once('SIGTERM', () => controller.abort());
		while (!controller.signal.aborted) {
			await run('sync');
			try {
				await sleep(config.watchIntervalMs, undefined, { signal: controller.signal });
			} catch {
				break;
			}
		}
		return;
	}

	const ok = await run(command === 'reconcile' ? 'reconcile' : 'sync');
	if (!ok) process.exitCode = 1;
}

main().catch((error) => {
	console.error(`[pb-media-sync] ${error instanceof Error ? error.message : String(error)}`);
	process.exit(1);
});
