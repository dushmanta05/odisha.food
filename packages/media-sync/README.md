# pb-media-sync

Sync [PocketBase](https://pocketbase.io) uploads to any S3-compatible bucket (Cloudflare R2, AWS S3, Backblaze B2, MinIO), generate responsive AVIF/WebP variants with Sharp, and write a manifest that frontends use for `<picture>` srcsets and image dimensions.

## What it does

- Authenticates to PocketBase as a superuser and discovers every file field from the collection schema.
- Syncs files attached to published `foods` (and their published `preparation_steps` images) plus `districts`, `ingredients` and `festivals`; drafts are skipped.
- Hashes each file (SHA-256) and skips unchanged files on later runs.
- Generates WebP + AVIF variants for configurable widths with Sharp, without upscaling.
- Uploads to `<collectionId>/<recordId>/<filename>` with originals cached for 30 days and variants (`variants/<original>/<width>.<format>`) cached immutably for a year.
- Writes `manifest.json` atomically (`version: 1`, `generatedAt`, entries keyed by original path) validated with Zod.
- `reconcile` verifies every manifest object exists remotely and repairs missing originals/variants; `--prune` deletes bucket objects not in the manifest.
- `--dry-run` shows what would change without touching storage or the manifest.

## Build

```sh
pnpm --filter pb-media-sync build   # outputs dist/index.js, dist/cli.js, dist/index.d.ts
```

## CLI

```sh
node packages/media-sync/dist/cli.js sync [--dry-run] [--prune] [--allow-empty]
node packages/media-sync/dist/cli.js reconcile [--dry-run] [--prune]
node packages/media-sync/dist/cli.js watch            # sync immediately, then poll
```

Environment:

| Variable                                                               | Notes                                                                 |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `CMS_URL`                                                              | PocketBase URL, default `http://127.0.0.1:5050`                       |
| `PB_ADMIN_EMAIL`, `PB_ADMIN_PASSWORD`                                  | superuser credentials (required)                                      |
| `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | S3-compatible target (required)                                       |
| `R2_REGION`                                                            | default `auto` (R2); use e.g. `us-east-1` for MinIO/S3                |
| `R2_FORCE_PATH_STYLE`                                                  | default `true` (path-style requests; works for R2 and MinIO)          |
| `MEDIA_MANIFEST`                                                       | manifest output path, default `apps/web/src/data/media-manifest.json` |
| `MEDIA_VARIANT_WIDTHS`                                                 | default `400,800,1200,1600`                                           |
| `MEDIA_VARIANT_FORMATS`                                                | default `avif,webp`                                                   |
| `MEDIA_WATCH_INTERVAL`                                                 | seconds for `watch`, default `60`                                     |

Run from the repository root (or set `MEDIA_MANIFEST` to an absolute path). The tool never deletes remote objects unless `--prune` is passed; it also refuses to replace a non-empty manifest when the source returns zero assets unless `--allow-empty` is given.

## Library

```ts
import {
	PocketBaseSource,
	createS3Storage,
	syncMedia,
	mediaKey,
	variantKey,
	mediaManifestSchema
} from 'pb-media-sync';

const source = new PocketBaseSource({ cmsUrl, email, password });
const storage = createS3Storage({ endpoint, bucket, region: 'auto', accessKeyId, secretAccessKey });
const result = await syncMedia({
	source,
	storage,
	manifestPath: 'media-manifest.json',
	widths: [400, 800, 1200, 1600],
	formats: ['avif', 'webp'],
	mode: 'sync'
});
```

## Manifest v1

```json
{
	"version": 1,
	"generatedAt": "2026-12-19T12:00:00.000Z",
	"entries": {
		"pbc_foods/rec123/dish.png": {
			"collection": "foods",
			"recordId": "rec123",
			"filename": "dish.png",
			"original": "pbc_foods/rec123/dish.png",
			"width": 1200,
			"height": 800,
			"bytes": 43100,
			"hash": "<sha256>",
			"variants": [
				{
					"width": 800,
					"height": 533,
					"format": "webp",
					"key": "variants/pbc_foods/rec123/dish.png/800.webp",
					"bytes": 21000,
					"hash": "<sha256>"
				}
			]
		}
	}
}
```

Public URLs are `<public-base-url>/<key>`. The web app's `apps/web/src/lib/media.ts` reads the manifest for srcsets and falls back to original URLs when an entry is missing.

## Tests

```sh
pnpm --filter pb-media-sync test   # unit tests with in-memory source/storage and real Sharp variants
```

Status: package is still marked `private` in `package.json`; it is designed to be published to npm later (`pb-media-sync`, MIT).
