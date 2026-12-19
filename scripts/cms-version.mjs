#!/usr/bin/env node
import { createHash } from 'node:crypto';

const CMS_URL = (process.env.CMS_URL || 'http://127.0.0.1:5050').replace(/\/+$/, '');
const COLLECTIONS = [
	'districts',
	'ingredients',
	'festivals',
	'foods',
	'aliases',
	'preparation_steps'
];

async function main() {
	const parts = [];
	for (const collection of COLLECTIONS) {
		const url = new URL(`/api/collections/${collection}/records`, CMS_URL);
		url.searchParams.set('perPage', '1');
		url.searchParams.set('sort', '-updated');
		url.searchParams.set('fields', 'id,updated');
		const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
		if (!response.ok) {
			throw new Error(`${collection}: HTTP ${response.status}`);
		}
		const payload = await response.json();
		const latest = payload.items?.[0];
		parts.push(
			`${collection}:${payload.totalItems ?? 0}:${latest?.id ?? ''}:${latest?.updated ?? ''}`
		);
	}
	const fingerprint = createHash('sha256').update(parts.join('|')).digest('hex');
	console.log(fingerprint);
}

main().catch((error) => {
	console.error(`[cms-version] ${error instanceof Error ? error.message : String(error)}`);
	process.exit(1);
});
