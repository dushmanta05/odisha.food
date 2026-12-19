#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CMS_URL = (process.env.CMS_URL || 'http://127.0.0.1:5050').replace(/\/$/, '');
const OUT = path.resolve(HERE, '../apps/web/src/data/cms-snapshot.json');

const COLLECTIONS = [
	{ name: 'districts', sort: 'name' },
	{ name: 'ingredients', sort: 'name' },
	{ name: 'festivals', sort: 'name' },
	{ name: 'foods', sort: 'name' },
	{ name: 'aliases', sort: 'name' },
	{ name: 'preparation_steps', sort: 'step_number' }
];

async function fetchAll(collection, sort) {
	const items = [];
	let page = 1;
	for (;;) {
		const url = new URL(`/api/collections/${collection}/records`, CMS_URL);
		url.searchParams.set('page', String(page));
		url.searchParams.set('perPage', '200');
		url.searchParams.set('sort', sort);
		const res = await fetch(url);
		if (!res.ok) throw new Error(`${collection}: HTTP ${res.status}`);
		const payload = await res.json();
		items.push(...payload.items);
		const totalPages = payload.totalPages ?? 1;
		if (page >= totalPages) break;
		page += 1;
	}
	return items;
}

const collections = {};
for (const { name, sort } of COLLECTIONS) {
	collections[name] = await fetchAll(name, sort);
	console.log(`${name}: ${collections[name].length}`);
}

if (collections.foods.length === 0) {
	console.warn(
		'Warning: no published foods were returned. The public API hides drafts, so publish entries before generating a snapshot.'
	);
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(
	OUT,
	`${JSON.stringify({ generatedAt: new Date().toISOString(), collections }, null, '\t')}\n`
);
console.log(`Wrote ${OUT}`);
