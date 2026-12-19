import { describe, expect, it } from 'vitest';
import { resolveMediaImage, type MediaManifestMap } from '../src/lib/media';

const manifest: MediaManifestMap = {
	'pbc_foods/f1/cover.png': {
		original: 'pbc_foods/f1/cover.png',
		width: 1200,
		height: 800,
		variants: [
			{
				width: 800,
				height: 533,
				format: 'webp',
				key: 'variants/pbc_foods/f1/cover.png/800.webp'
			},
			{
				width: 400,
				height: 267,
				format: 'avif',
				key: 'variants/pbc_foods/f1/cover.png/400.avif'
			},
			{
				width: 800,
				height: 533,
				format: 'avif',
				key: 'variants/pbc_foods/f1/cover.png/800.avif'
			},
			{
				width: 400,
				height: 267,
				format: 'webp',
				key: 'variants/pbc_foods/f1/cover.png/400.webp'
			}
		]
	}
};

describe('resolveMediaImage', () => {
	it('returns null for empty references', () => {
		expect(resolveMediaImage(null, manifest)).toBeNull();
	});

	it('builds ordered avif and webp srcsets from manifest variants', () => {
		const image = resolveMediaImage('pbc_foods/f1/cover.png', manifest);
		expect(image).toEqual({
			src: '/api/files/pbc_foods/f1/cover.png',
			width: 1200,
			height: 800,
			sources: [
				{
					type: 'image/avif',
					srcset:
						'/api/files/variants/pbc_foods/f1/cover.png/400.avif 400w, /api/files/variants/pbc_foods/f1/cover.png/800.avif 800w'
				},
				{
					type: 'image/webp',
					srcset:
						'/api/files/variants/pbc_foods/f1/cover.png/400.webp 400w, /api/files/variants/pbc_foods/f1/cover.png/800.webp 800w'
				}
			]
		});
	});

	it('falls back to the original URL when the manifest has no entry', () => {
		expect(resolveMediaImage('pbc_foods/f2/dish.png', manifest)).toEqual({
			src: '/api/files/pbc_foods/f2/dish.png',
			width: null,
			height: null,
			sources: []
		});
	});
});
