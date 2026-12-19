import path from 'node:path';
import { VARIANT_FORMATS, type VariantFormat } from './keys';

export interface MediaSyncConfig {
	cmsUrl: string;
	email: string;
	password: string;
	endpoint: string;
	bucket: string;
	region: string;
	accessKeyId: string;
	secretAccessKey: string;
	forcePathStyle: boolean;
	manifestPath: string;
	widths: number[];
	formats: VariantFormat[];
	watchIntervalMs: number;
}

function required(env: NodeJS.ProcessEnv, name: string, missing: string[]): string {
	const value = env[name]?.trim();
	if (!value) missing.push(name);
	return value ?? '';
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): MediaSyncConfig {
	const missing: string[] = [];
	const cmsUrl = (env.CMS_URL || 'http://127.0.0.1:5050').trim().replace(/\/+$/, '');
	const email = required(env, 'PB_ADMIN_EMAIL', missing);
	const password = required(env, 'PB_ADMIN_PASSWORD', missing);
	const endpoint = required(env, 'R2_ENDPOINT', missing).replace(/\/+$/, '');
	const bucket = required(env, 'R2_BUCKET', missing);
	const accessKeyId = required(env, 'R2_ACCESS_KEY_ID', missing);
	const secretAccessKey = required(env, 'R2_SECRET_ACCESS_KEY', missing);

	if (missing.length > 0) {
		throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
	}

	const widths = (env.MEDIA_VARIANT_WIDTHS || '400,800,1200,1600')
		.split(',')
		.map((value) => Number(value.trim()))
		.filter((value) => Number.isInteger(value) && value > 0);
	if (widths.length === 0) {
		throw new Error('MEDIA_VARIANT_WIDTHS must contain at least one positive integer width');
	}

	const formats = (env.MEDIA_VARIANT_FORMATS || VARIANT_FORMATS.join(','))
		.split(',')
		.map((value) => value.trim())
		.filter((value): value is VariantFormat =>
			(VARIANT_FORMATS as readonly string[]).includes(value)
		);
	if (formats.length === 0) {
		throw new Error(`MEDIA_VARIANT_FORMATS must include one of: ${VARIANT_FORMATS.join(', ')}`);
	}

	const intervalSeconds = Number(env.MEDIA_WATCH_INTERVAL || 60);
	if (!Number.isFinite(intervalSeconds) || intervalSeconds <= 0) {
		throw new Error('MEDIA_WATCH_INTERVAL must be a positive number of seconds');
	}

	return {
		cmsUrl,
		email,
		password,
		endpoint,
		bucket,
		region: env.R2_REGION?.trim() || 'auto',
		accessKeyId,
		secretAccessKey,
		forcePathStyle: env.R2_FORCE_PATH_STYLE !== 'false',
		manifestPath: path.resolve(env.MEDIA_MANIFEST || 'apps/web/src/data/media-manifest.json'),
		widths: [...new Set(widths)].sort((a, b) => a - b),
		formats: [...new Set(formats)],
		watchIntervalMs: intervalSeconds * 1000
	};
}
