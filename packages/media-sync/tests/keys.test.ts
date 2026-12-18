import { describe, expect, it } from 'vitest';
import { mediaKey, variantKey } from '../src/keys';

describe('mediaKey', () => {
	it('builds a logical key from collection, record and filename', () => {
		expect(mediaKey({ collection: 'foods', recordId: 'rec123', filename: 'chhena-poda.jpg' })).toBe(
			'foods/rec123/chhena-poda.jpg'
		);
	});

	it.each([
		{ collection: 'foods', recordId: 'rec123', filename: '../secret' },
		{ collection: 'foods', recordId: 'rec/123', filename: 'photo.jpg' },
		{ collection: '', recordId: 'rec123', filename: 'photo.jpg' },
		{ collection: 'foods', recordId: 'rec123', filename: '..' }
	])('rejects unsafe parts %j', (parts) => {
		expect(() => mediaKey(parts)).toThrow(/invalid media/);
	});
});

describe('variantKey', () => {
	it('namespaces variants under the original key', () => {
		expect(variantKey('foods/rec123/chhena-poda.jpg', { width: 800, format: 'webp' })).toBe(
			'variants/foods/rec123/chhena-poda.jpg/800.webp'
		);
	});

	it('rejects malformed original keys and widths', () => {
		expect(() => variantKey('foods/rec123', { width: 800, format: 'avif' })).toThrow(
			/invalid media key/
		);
		expect(() => variantKey('foods/rec123/a.jpg', { width: 0, format: 'avif' })).toThrow(
			/invalid variant width/
		);
	});
});
