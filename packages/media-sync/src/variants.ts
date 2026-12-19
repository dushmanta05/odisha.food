import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { variantKey, type VariantFormat } from './keys';

export function sha256(bytes: Uint8Array): string {
	return createHash('sha256').update(bytes).digest('hex');
}

export interface ProcessOptions {
	widths: number[];
	formats: VariantFormat[];
}

export interface GeneratedVariant {
	width: number;
	height: number;
	format: VariantFormat;
	key: string;
	bytes: number;
	hash: string;
	body: Uint8Array;
}

export interface ProcessedAsset {
	hash: string;
	width: number;
	height: number;
	bytes: number;
	variants: GeneratedVariant[];
}

export function contentTypeForFormat(format: VariantFormat): string {
	return format === 'avif' ? 'image/avif' : 'image/webp';
}

export async function processAsset(
	key: string,
	bytes: Uint8Array,
	options: ProcessOptions
): Promise<ProcessedAsset> {
	const hash = sha256(bytes);
	const metadata = await sharp(bytes, { failOn: 'error' }).metadata();
	if (!metadata.width || !metadata.height) {
		throw new Error(`Unable to read image dimensions for ${key}`);
	}
	const originalWidth = metadata.width;
	const originalHeight = metadata.height;
	const widths = [...new Set(options.widths)]
		.filter((width) => width > 0 && width <= originalWidth)
		.sort((a, b) => a - b);
	const formats = [...new Set(options.formats)];
	const variants: GeneratedVariant[] = [];

	for (const width of widths) {
		for (const format of formats) {
			const result = await sharp(bytes, { failOn: 'error' })
				.rotate()
				.resize({ width, withoutEnlargement: true })
				.toFormat(format, format === 'avif' ? { quality: 50 } : { quality: 80 })
				.toBuffer({ resolveWithObject: true });
			const body = new Uint8Array(result.data);
			variants.push({
				width: result.info.width,
				height: result.info.height,
				format,
				key: variantKey(key, { width, format }),
				bytes: body.byteLength,
				hash: sha256(body),
				body
			});
		}
	}

	return {
		hash,
		width: originalWidth,
		height: originalHeight,
		bytes: bytes.byteLength,
		variants
	};
}
