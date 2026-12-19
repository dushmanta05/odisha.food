import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { env } from './env';

const manifestSchema = z.object({
	version: z.literal(1),
	generatedAt: z.string(),
	entries: z.record(
		z.string(),
		z.object({
			original: z.string(),
			width: z.number().int().positive(),
			height: z.number().int().positive(),
			variants: z.array(
				z.object({
					width: z.number().int().positive(),
					height: z.number().int().positive(),
					format: z.enum(['avif', 'webp']),
					key: z.string().min(1)
				})
			)
		})
	)
});

export type MediaManifestMap = z.infer<typeof manifestSchema>['entries'];

function loadManifest(): MediaManifestMap {
	const file = path.resolve(process.cwd(), env.mediaManifest);
	try {
		if (!fs.existsSync(file)) return {};
		const parsed = manifestSchema.parse(JSON.parse(fs.readFileSync(file, 'utf8')));
		return parsed.entries;
	} catch (error) {
		console.warn(
			`[media] ignoring unreadable media manifest ${file}: ${error instanceof Error ? error.message : String(error)}`
		);
		return {};
	}
}

export const mediaManifest: MediaManifestMap = loadManifest();

export function mediaUrl(relativePath: string | null | undefined): string | null {
	if (!relativePath) return null;
	return `${env.mediaBaseUrl}/${relativePath}`;
}

export function mediaRef(
	collectionId: string,
	recordId: string,
	filename: string | null | undefined
): string | null {
	if (!filename) return null;
	const parts = [collectionId, recordId, filename].map(encodeURIComponent);
	return parts.join('/');
}

export interface MediaSourceSet {
	type: string;
	srcset: string;
}

export interface MediaImage {
	src: string;
	width: number | null;
	height: number | null;
	sources: MediaSourceSet[];
}

export function resolveMediaImage(
	relativePath: string | null | undefined,
	manifest: MediaManifestMap
): MediaImage | null {
	if (!relativePath) return null;
	const src = mediaUrl(relativePath);
	if (!src) return null;
	const entry = manifest[relativePath];
	if (!entry) return { src, width: null, height: null, sources: [] };

	const sources: MediaSourceSet[] = [];
	for (const format of ['avif', 'webp'] as const) {
		const srcset = entry.variants
			.filter((variant) => variant.format === format)
			.sort((a, b) => a.width - b.width)
			.map((variant) => `${mediaUrl(variant.key)} ${variant.width}w`)
			.join(', ');
		if (srcset) sources.push({ type: `image/${format}`, srcset });
	}
	return { src, width: entry.width, height: entry.height, sources };
}

export function mediaImage(relativePath: string | null | undefined): MediaImage | null {
	return resolveMediaImage(relativePath, mediaManifest);
}
