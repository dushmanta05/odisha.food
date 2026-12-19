import snapshotFallback from '../data/cms-snapshot.json';
import { env } from './env';
import { normalizeRaw, type RawCollections, type SiteData } from './normalize';

const COLLECTIONS = [
	{ name: 'districts', sort: 'name' },
	{ name: 'ingredients', sort: 'name' },
	{ name: 'festivals', sort: 'name' },
	{ name: 'foods', sort: 'name' },
	{ name: 'aliases', sort: 'name' },
	{ name: 'preparation_steps', sort: 'step_number' }
] as const;

interface PocketBaseList {
	items: unknown[];
	totalPages?: number;
}

async function fetchAll(collection: string, sort: string): Promise<unknown[]> {
	const items: unknown[] = [];
	let page = 1;
	for (;;) {
		const url = new URL(`/api/collections/${collection}/records`, env.cmsUrl);
		url.searchParams.set('page', String(page));
		url.searchParams.set('perPage', '200');
		url.searchParams.set('sort', sort);
		const response = await fetch(url, {
			headers: { accept: 'application/json' },
			signal: AbortSignal.timeout(5000)
		});
		if (!response.ok) {
			throw new Error(`${collection}: HTTP ${response.status}`);
		}
		const payload = (await response.json()) as PocketBaseList;
		if (!Array.isArray(payload.items)) {
			throw new Error(`${collection}: unexpected response shape`);
		}
		items.push(...payload.items);
		const totalPages = payload.totalPages ?? 1;
		if (page >= totalPages) break;
		page += 1;
	}
	return items;
}

async function fetchLive(): Promise<RawCollections> {
	const entries = await Promise.all(
		COLLECTIONS.map(async (collection) => [
			collection.name,
			await fetchAll(collection.name, collection.sort)
		])
	);
	return Object.fromEntries(entries) as unknown as RawCollections;
}

function snapshotCollections(): RawCollections {
	const snapshot = snapshotFallback as unknown as { collections?: RawCollections };
	if (!snapshot.collections) {
		throw new Error('cms-snapshot.json is missing its collections field. Run pnpm cms:snapshot.');
	}
	return snapshot.collections;
}

let cached: Promise<SiteData> | undefined;

async function load(): Promise<SiteData> {
	try {
		return normalizeRaw(await fetchLive());
	} catch (error) {
		const reason = error instanceof Error ? error.message : String(error);
		if (env.requireLive) {
			throw new Error(`CMS is required for this build but ${env.cmsUrl} failed: ${reason}`, {
				cause: error
			});
		}
		console.warn(
			`[cms] ${env.cmsUrl} unavailable (${reason}); using the committed snapshot. Production builds run with CMS_REQUIRE_LIVE=1.`
		);
		return normalizeRaw(snapshotCollections());
	}
}

export function getSiteData(): Promise<SiteData> {
	cached ??= load();
	return cached;
}
