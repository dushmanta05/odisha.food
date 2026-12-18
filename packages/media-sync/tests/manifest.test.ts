import { describe, expect, it } from 'vitest';
import { mediaKey, variantKey } from '../src/keys';
import { MEDIA_MANIFEST_VERSION, mediaManifestSchema } from '../src/manifest';

const hash = 'a'.repeat(64);
const originalKey = mediaKey({ collection: 'foods', recordId: 'rec123', filename: 'poda.jpg' });

const validManifest = {
	version: MEDIA_MANIFEST_VERSION,
	generatedAt: '2026-12-18T12:00:00.000Z',
	entries: {
		[originalKey]: {
			collection: 'foods',
			recordId: 'rec123',
			filename: 'poda.jpg',
			original: originalKey,
			width: 1600,
			height: 1200,
			bytes: 240_000,
			hash,
			variants: [
				{
					width: 800,
					height: 600,
					format: 'webp' as const,
					key: variantKey(originalKey, { width: 800, format: 'webp' }),
					bytes: 52_000,
					hash
				}
			]
		}
	}
};

describe('mediaManifestSchema', () => {
	it('accepts a valid manifest', () => {
		const parsed = mediaManifestSchema.parse(validManifest);
		expect(parsed.entries[originalKey]?.variants).toHaveLength(1);
	});

	it('rejects a mismatched entry key', () => {
		const broken = {
			...validManifest,
			entries: { 'foods/other/poda.jpg': validManifest.entries[originalKey] }
		};
		expect(() => mediaManifestSchema.parse(broken)).toThrow(/must match its manifest key/);
	});

	it('rejects unknown versions, formats and non-sha hashes', () => {
		expect(() => mediaManifestSchema.parse({ ...validManifest, version: 2 })).toThrow();
		const badFormat = structuredClone(validManifest);
		badFormat.entries[originalKey].variants[0].format = 'png' as 'webp';
		expect(() => mediaManifestSchema.parse(badFormat)).toThrow();
		const badHash = structuredClone(validManifest);
		badHash.entries[originalKey].hash = 'not-a-hash';
		expect(() => mediaManifestSchema.parse(badHash)).toThrow();
	});
});
