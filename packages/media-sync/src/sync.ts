import fs from 'node:fs';
import path from 'node:path';
import type { VariantFormat } from './keys';
import {
	MEDIA_MANIFEST_VERSION,
	mediaManifestSchema,
	type MediaManifest,
	type MediaManifestEntry
} from './manifest';
import type { MediaSource, SourceAsset } from './pocketbase';
import type { MediaStorage } from './storage';
import { contentTypeForFormat, processAsset, sha256, type ProcessedAsset } from './variants';

export interface SyncOptions {
	source: MediaSource;
	storage: MediaStorage;
	manifestPath: string;
	widths: number[];
	formats: VariantFormat[];
	mode?: 'sync' | 'reconcile';
	dryRun?: boolean;
	prune?: boolean;
	allowEmpty?: boolean;
	logger?: (message: string) => void;
	now?: () => Date;
}

export interface SyncResult {
	mode: 'sync' | 'reconcile';
	dryRun: boolean;
	manifest: MediaManifest;
	assets: number;
	uploaded: string[];
	skipped: string[];
	deleted: string[];
}

const IMAGE_TYPES: Record<string, string> = {
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.png': 'image/png',
	'.webp': 'image/webp',
	'.avif': 'image/avif',
	'.gif': 'image/gif',
	'.svg': 'image/svg+xml'
};

const ORIGINAL_CACHE = 'public, max-age=2592000';
const VARIANT_CACHE = 'public, max-age=31536000, immutable';

function contentTypeForFilename(filename: string): string {
	return IMAGE_TYPES[path.extname(filename).toLowerCase()] ?? 'application/octet-stream';
}

function readExistingManifest(manifestPath: string): MediaManifest | null {
	if (!fs.existsSync(manifestPath)) return null;
	const raw = fs.readFileSync(manifestPath, 'utf8');
	try {
		return mediaManifestSchema.parse(JSON.parse(raw));
	} catch (error) {
		throw new Error(
			`Existing manifest at ${manifestPath} is invalid: ${error instanceof Error ? error.message : String(error)}`,
			{ cause: error }
		);
	}
}

function entryFromProcessed(asset: SourceAsset, processed: ProcessedAsset): MediaManifestEntry {
	return {
		collection: asset.collectionName,
		recordId: asset.recordId,
		filename: asset.filename,
		original: asset.key,
		width: processed.width,
		height: processed.height,
		bytes: processed.bytes,
		hash: processed.hash,
		variants: processed.variants.map((variant) => ({
			width: variant.width,
			height: variant.height,
			format: variant.format,
			key: variant.key,
			bytes: variant.bytes,
			hash: variant.hash
		}))
	};
}

function entryKeys(entry: MediaManifestEntry): string[] {
	return [entry.original, ...entry.variants.map((variant) => variant.key)];
}

async function uploadAsset(
	asset: SourceAsset,
	processed: ProcessedAsset,
	storage: MediaStorage,
	onlyMissing: boolean,
	uploaded: string[]
): Promise<void> {
	if (!onlyMissing || !(await storage.exists(asset.key))) {
		await storage.put(asset.key, asset.bytes, {
			contentType: contentTypeForFilename(asset.filename),
			cacheControl: ORIGINAL_CACHE
		});
		uploaded.push(asset.key);
	}
	for (const variant of processed.variants) {
		if (!onlyMissing || !(await storage.exists(variant.key))) {
			await storage.put(variant.key, variant.body, {
				contentType: contentTypeForFormat(variant.format),
				cacheControl: VARIANT_CACHE
			});
			uploaded.push(variant.key);
		}
	}
}

export async function syncMedia(options: SyncOptions): Promise<SyncResult> {
	const mode = options.mode ?? 'sync';
	const dryRun = options.dryRun ?? false;
	const logger = options.logger ?? (() => undefined);
	const existing = readExistingManifest(options.manifestPath);
	const assets = await options.source.listAssets();
	assets.sort((a, b) => a.key.localeCompare(b.key));

	if (
		assets.length === 0 &&
		!options.allowEmpty &&
		existing &&
		Object.keys(existing.entries).length > 0
	) {
		throw new Error(
			'Source returned no media assets, refusing to replace a non-empty manifest. Pass --allow-empty to override.'
		);
	}

	const entries: Record<string, MediaManifestEntry> = {};
	const uploaded: string[] = [];
	const skipped: string[] = [];

	for (const asset of assets) {
		const hash = sha256(asset.bytes);
		const previous = existing?.entries[asset.key];
		const unchanged = previous?.hash === hash;

		if (unchanged && previous) {
			if (mode === 'reconcile' && !dryRun) {
				const missing: string[] = [];
				for (const key of entryKeys(previous)) {
					if (!(await options.storage.exists(key))) missing.push(key);
				}
				if (missing.length > 0) {
					logger(`${asset.key}: repairing ${missing.length} missing remote object(s)`);
					const processed = await processAsset(asset.key, asset.bytes, {
						widths: options.widths,
						formats: options.formats
					});
					await uploadAsset(asset, processed, options.storage, true, uploaded);
					entries[asset.key] = entryFromProcessed(asset, processed);
				} else {
					skipped.push(asset.key);
					entries[asset.key] = previous;
				}
			} else {
				skipped.push(asset.key);
				entries[asset.key] = previous;
			}
			continue;
		}

		logger(
			`${asset.key}: ${previous ? 'changed' : 'new'} — generating variants${dryRun ? ' (dry-run)' : ''}`
		);
		const processed = await processAsset(asset.key, asset.bytes, {
			widths: options.widths,
			formats: options.formats
		});
		if (dryRun) {
			uploaded.push(asset.key, ...processed.variants.map((variant) => variant.key));
		} else {
			await uploadAsset(asset, processed, options.storage, false, uploaded);
		}
		entries[asset.key] = entryFromProcessed(asset, processed);
	}

	const manifest: MediaManifest = {
		version: MEDIA_MANIFEST_VERSION,
		generatedAt: (options.now ?? (() => new Date()))().toISOString(),
		entries
	};
	mediaManifestSchema.parse(manifest);

	const deleted: string[] = [];
	if (options.prune) {
		const desired = new Set<string>();
		for (const entry of Object.values(entries)) {
			for (const key of entryKeys(entry)) desired.add(key);
		}
		const remoteKeys = await options.storage.list();
		for (const key of remoteKeys) {
			if (!desired.has(key)) {
				logger(`${key}: ${dryRun ? 'would delete' : 'deleting'} (not in manifest)`);
				if (!dryRun) await options.storage.delete(key);
				deleted.push(key);
			}
		}
	}

	if (!dryRun) {
		const directory = path.dirname(options.manifestPath);
		fs.mkdirSync(directory, { recursive: true });
		const temporary = `${options.manifestPath}.${process.pid}.tmp`;
		fs.writeFileSync(temporary, `${JSON.stringify(manifest, null, '\t')}\n`);
		fs.renameSync(temporary, options.manifestPath);
	}

	return {
		mode,
		dryRun,
		manifest,
		assets: assets.length,
		uploaded,
		skipped,
		deleted
	};
}
