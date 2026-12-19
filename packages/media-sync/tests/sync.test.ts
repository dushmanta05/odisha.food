import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mediaKey } from '../src/keys';
import { mediaManifestSchema } from '../src/manifest';
import type { MediaSource, SourceAsset } from '../src/pocketbase';
import type { MediaStorage, PutOptions } from '../src/storage';
import { syncMedia } from '../src/sync';

class MemoryStorage implements MediaStorage {
	objects = new Map<string, { body: Uint8Array; options: PutOptions }>();
	puts: string[] = [];
	deletes: string[] = [];

	async put(key: string, body: Uint8Array, options: PutOptions) {
		this.objects.set(key, { body: Uint8Array.from(body), options });
		this.puts.push(key);
	}
	async exists(key: string) {
		return this.objects.has(key);
	}
	async list(prefix = '') {
		return [...this.objects.keys()].filter((key) => key.startsWith(prefix)).sort();
	}
	async delete(key: string) {
		this.objects.delete(key);
		this.deletes.push(key);
	}
}

class MemorySource implements MediaSource {
	constructor(public assets: SourceAsset[]) {}
	async listAssets() {
		return this.assets;
	}
}

async function makePng(width: number, height: number, color: string): Promise<Uint8Array> {
	const buffer = await sharp({
		create: { width, height, channels: 3, background: color }
	})
		.png()
		.toBuffer();
	return new Uint8Array(buffer);
}

async function asset(overrides: Partial<SourceAsset> = {}): Promise<SourceAsset> {
	const filename = overrides.filename ?? 'dish.png';
	const recordId = overrides.recordId ?? 'rec1';
	const collectionId = overrides.collectionId ?? 'pbc_foods';
	return {
		key: mediaKey({ collection: collectionId, recordId, filename }),
		collectionId,
		collectionName: 'foods',
		recordId,
		filename,
		bytes: overrides.bytes ?? (await makePng(300, 200, '#a8452a'))
	};
}

const WIDTHS = [100, 200];
const FORMATS = ['webp', 'avif'] as const;

let tempDir: string;
let manifestPath: string;

beforeEach(() => {
	tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pb-media-sync-'));
	manifestPath = path.join(tempDir, 'media-manifest.json');
});

afterEach(() => {
	fs.rmSync(tempDir, { recursive: true, force: true });
});

function options(source: MediaSource, storage: MediaStorage, extra = {}) {
	return {
		source,
		storage,
		manifestPath,
		widths: WIDTHS,
		formats: [...FORMATS],
		now: () => new Date('2026-12-19T12:00:00.000Z'),
		...extra
	};
}

describe('syncMedia', () => {
	it('uploads originals and variants and writes a valid manifest', async () => {
		const source = new MemorySource([await asset()]);
		const storage = new MemoryStorage();
		const result = await syncMedia(options(source, storage));

		expect(result.assets).toBe(1);
		expect(result.uploaded).toHaveLength(5);
		expect(result.skipped).toEqual([]);
		expect(storage.puts.sort()).toEqual(
			[
				'pbc_foods/rec1/dish.png',
				'variants/pbc_foods/rec1/dish.png/100.avif',
				'variants/pbc_foods/rec1/dish.png/100.webp',
				'variants/pbc_foods/rec1/dish.png/200.avif',
				'variants/pbc_foods/rec1/dish.png/200.webp'
			].sort()
		);

		const manifest = mediaManifestSchema.parse(JSON.parse(fs.readFileSync(manifestPath, 'utf8')));
		const entry = manifest.entries['pbc_foods/rec1/dish.png'];
		expect(entry).toMatchObject({
			collection: 'foods',
			recordId: 'rec1',
			filename: 'dish.png',
			original: 'pbc_foods/rec1/dish.png',
			width: 300,
			height: 200
		});
		expect(entry.hash).toMatch(/^[a-f0-9]{64}$/);
		expect(entry.variants).toHaveLength(4);
		expect(entry.variants.find((variant) => variant.key.endsWith('200.webp'))).toMatchObject({
			width: 200,
			format: 'webp'
		});
		expect(storage.objects.get('variants/pbc_foods/rec1/dish.png/200.webp')?.options).toEqual({
			contentType: 'image/webp',
			cacheControl: 'public, max-age=31536000, immutable'
		});
		expect(storage.objects.get('pbc_foods/rec1/dish.png')?.options.contentType).toBe('image/png');
	});

	it('skips unchanged files on the next run', async () => {
		const item = await asset();
		const storage = new MemoryStorage();
		await syncMedia(options(new MemorySource([item]), storage));
		storage.puts = [];

		const result = await syncMedia(options(new MemorySource([item]), storage));
		expect(result.uploaded).toEqual([]);
		expect(result.skipped).toEqual(['pbc_foods/rec1/dish.png']);
		expect(storage.puts).toEqual([]);
	});

	it('re-uploads when the file content changes', async () => {
		const storage = new MemoryStorage();
		const first = await asset();
		await syncMedia(options(new MemorySource([first]), storage));
		const before = mediaManifestSchema.parse(JSON.parse(fs.readFileSync(manifestPath, 'utf8')));
		storage.puts = [];

		const changed = await asset({ bytes: await makePng(300, 200, '#2f4a6d') });
		const result = await syncMedia(options(new MemorySource([changed]), storage));
		expect(result.uploaded).toHaveLength(5);
		const after = mediaManifestSchema.parse(JSON.parse(fs.readFileSync(manifestPath, 'utf8')));
		expect(after.entries['pbc_foods/rec1/dish.png'].hash).not.toBe(
			before.entries['pbc_foods/rec1/dish.png'].hash
		);
	});

	it('reconcile repairs only missing remote objects without regenerating complete ones', async () => {
		const item = await asset();
		const storage = new MemoryStorage();
		await syncMedia(options(new MemorySource([item]), storage));
		const missingKey = 'variants/pbc_foods/rec1/dish.png/200.avif';
		storage.objects.delete(missingKey);
		storage.puts = [];

		const result = await syncMedia(
			options(new MemorySource([item]), storage, { mode: 'reconcile' })
		);
		expect(result.uploaded).toEqual([missingKey]);
		expect(storage.objects.has(missingKey)).toBe(true);

		storage.puts = [];
		const second = await syncMedia(
			options(new MemorySource([item]), storage, { mode: 'reconcile' })
		);
		expect(second.uploaded).toEqual([]);
		expect(second.skipped).toEqual(['pbc_foods/rec1/dish.png']);
	});

	it('dry-run plans uploads without writing storage or the manifest', async () => {
		const storage = new MemoryStorage();
		const result = await syncMedia(
			options(new MemorySource([await asset()]), storage, { dryRun: true })
		);
		expect(result.dryRun).toBe(true);
		expect(result.uploaded).toHaveLength(5);
		expect(storage.puts).toEqual([]);
		expect(fs.existsSync(manifestPath)).toBe(false);
	});

	it('prunes stale remote objects and removed source assets', async () => {
		const first = await asset();
		const second = await asset({
			collectionId: 'pbc_districts',
			collectionName: 'districts',
			recordId: 'rec2',
			filename: 'hero.png'
		});
		const storage = new MemoryStorage();
		await syncMedia(options(new MemorySource([first, second]), storage));
		storage.objects.set('stale/object.png', {
			body: new Uint8Array([1]),
			options: { contentType: '', cacheControl: '' }
		});
		storage.puts = [];

		const result = await syncMedia(options(new MemorySource([first]), storage, { prune: true }));
		expect(result.uploaded).toEqual([]);
		expect(result.skipped).toEqual([first.key]);
		expect(result.deleted).toContain('stale/object.png');
		expect(result.deleted).toContain(second.key);
		expect(result.deleted).toContain('variants/pbc_districts/rec2/hero.png/200.webp');
		expect(storage.deletes).toContain('stale/object.png');

		const manifest = mediaManifestSchema.parse(JSON.parse(fs.readFileSync(manifestPath, 'utf8')));
		expect(Object.keys(manifest.entries)).toEqual([first.key]);
	});

	it('refuses to wipe a non-empty manifest from an empty source unless allowed', async () => {
		const storage = new MemoryStorage();
		await syncMedia(options(new MemorySource([await asset()]), storage));

		await expect(syncMedia(options(new MemorySource([]), storage))).rejects.toThrow(
			/refusing to replace a non-empty manifest/
		);
		const allowed = await syncMedia(options(new MemorySource([]), storage, { allowEmpty: true }));
		expect(allowed.manifest.entries).toEqual({});
	});

	it('rejects corrupt source images', async () => {
		const bad = await asset({ bytes: new Uint8Array([1, 2, 3, 4]) });
		await expect(
			syncMedia(options(new MemorySource([bad]), new MemoryStorage()))
		).rejects.toThrow();
	});
});
