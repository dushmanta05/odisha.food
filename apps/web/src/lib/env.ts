import { z } from 'zod';

const raw = import.meta.env as Record<string, string | undefined>;

function clean(value: string | undefined): string | undefined {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
}

const envSchema = z.object({
	cmsUrl: z.url().default('http://127.0.0.1:5050'),
	mediaBaseUrl: z.string().min(1).default('/api/files'),
	mediaManifest: z.string().min(1).default('src/data/media-manifest.json'),
	requireLive: z.boolean().default(false)
});

const parsed = envSchema.parse({
	cmsUrl: clean(raw.CMS_URL),
	mediaBaseUrl: clean(raw.MEDIA_BASE_URL)?.replace(/\/+$/, ''),
	mediaManifest: clean(raw.MEDIA_MANIFEST),
	requireLive: ['1', 'true', 'yes'].includes((clean(raw.CMS_REQUIRE_LIVE) ?? '').toLowerCase())
});

export const env = {
	cmsUrl: parsed.cmsUrl.replace(/\/+$/, ''),
	mediaBaseUrl: parsed.mediaBaseUrl,
	mediaManifest: parsed.mediaManifest,
	requireLive: parsed.requireLive
};
