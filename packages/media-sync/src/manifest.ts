import { z } from 'zod';
import { VARIANT_FORMATS } from './keys';

export const MEDIA_MANIFEST_VERSION = 1 as const;

export const mediaVariantSchema = z.object({
	width: z.number().int().positive(),
	height: z.number().int().positive(),
	format: z.enum(VARIANT_FORMATS),
	key: z.string().min(1),
	bytes: z.number().int().nonnegative(),
	hash: z.string().regex(/^[a-f0-9]{64}$/)
});

export const mediaManifestEntrySchema = z.object({
	collection: z.string().min(1),
	recordId: z.string().min(1),
	filename: z.string().min(1),
	original: z.string().min(1),
	width: z.number().int().positive(),
	height: z.number().int().positive(),
	bytes: z.number().int().nonnegative(),
	hash: z.string().regex(/^[a-f0-9]{64}$/),
	variants: z.array(mediaVariantSchema)
});

export const mediaManifestSchema = z
	.object({
		version: z.literal(MEDIA_MANIFEST_VERSION),
		generatedAt: z.iso.datetime(),
		entries: z.record(z.string(), mediaManifestEntrySchema)
	})
	.superRefine((manifest, ctx) => {
		for (const [key, entry] of Object.entries(manifest.entries)) {
			if (key !== entry.original) {
				ctx.addIssue({
					code: 'custom',
					path: ['entries', key, 'original'],
					message: 'entry original must match its manifest key'
				});
			}
		}
	});

export type MediaVariant = z.infer<typeof mediaVariantSchema>;
export type MediaManifestEntry = z.infer<typeof mediaManifestEntrySchema>;
export type MediaManifest = z.infer<typeof mediaManifestSchema>;
