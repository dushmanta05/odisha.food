export const VARIANT_WIDTHS = [400, 800, 1200, 1600] as const;
export const VARIANT_FORMATS = ['avif', 'webp'] as const;

export type VariantFormat = (typeof VARIANT_FORMATS)[number];
export type VariantWidth = (typeof VARIANT_WIDTHS)[number];

const segmentPattern = /^[A-Za-z0-9._-]+$/;

function assertSegment(name: string, value: string): void {
	if (!value || value === '.' || value === '..' || !segmentPattern.test(value)) {
		throw new Error(`invalid media ${name}: ${JSON.stringify(value)}`);
	}
}

export interface MediaKeyParts {
	collection: string;
	recordId: string;
	filename: string;
}

export function mediaKey({ collection, recordId, filename }: MediaKeyParts): string {
	assertSegment('collection', collection);
	assertSegment('recordId', recordId);
	assertSegment('filename', filename);
	return `${collection}/${recordId}/${filename}`;
}

export function variantKey(
	originalKey: string,
	variant: { width: number; format: VariantFormat }
): string {
	if (!Number.isInteger(variant.width) || variant.width <= 0) {
		throw new Error(`invalid variant width: ${variant.width}`);
	}
	const parts = originalKey.split('/');
	if (
		parts.length < 3 ||
		parts.some((part) => !part || part === '.' || part === '..' || !segmentPattern.test(part))
	) {
		throw new Error(`invalid media key: ${JSON.stringify(originalKey)}`);
	}
	return `variants/${originalKey}/${variant.width}.${variant.format}`;
}
