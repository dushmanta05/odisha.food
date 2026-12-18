# pb-media-sync

Reusable package that syncs PocketBase uploads to any S3-compatible bucket (Cloudflare R2, AWS S3, Backblaze B2, MinIO), generating responsive WebP/AVIF variants and a JSON manifest for frontends.

Phase 0 contains the logical media key helpers and manifest v1 schema with Zod validation. Sync, watch, reconcile, and variant generation land in Phase 3; the package is marked `private` until it is ready to publish to npm.
