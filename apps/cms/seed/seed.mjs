#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PB_URL = (process.env.CMS_URL || 'http://127.0.0.1:5050').replace(/\/$/, '');
const EMAIL = process.env.PB_ADMIN_EMAIL;
const PASSWORD = process.env.PB_ADMIN_PASSWORD;
const UPDATE = process.env.SEED_UPDATE === '1';
const REPLACE_COVERS = process.env.SEED_REPLACE_COVERS === '1';

const readData = (name) => JSON.parse(fs.readFileSync(path.join(HERE, 'data', name), 'utf8'));
const districtsData = readData('districts.json');
const ingredientsData = readData('ingredients.json');
const festivalsData = readData('festivals.json');
const foodsData = readData('foods.json');

if (!EMAIL || !PASSWORD) {
	console.error('Set PB_ADMIN_EMAIL and PB_ADMIN_PASSWORD in the repo-root .env first.');
	process.exit(1);
}

let token = '';
const stats = { created: 0, updated: 0, skipped: 0, covers: 0 };

async function api(method, endpoint, body) {
	const isForm = body instanceof FormData;
	const headers = {};
	if (token) headers.Authorization = token;
	if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
	const res = await fetch(PB_URL + endpoint, {
		method,
		headers,
		body: body === undefined ? undefined : isForm ? body : JSON.stringify(body)
	});
	const text = await res.text();
	let data;
	try {
		data = text ? JSON.parse(text) : {};
	} catch {
		data = { message: text };
	}
	if (!res.ok) {
		throw new Error(
			`${method} ${endpoint} -> ${res.status}: ${data.message ?? text} ${JSON.stringify(data.data ?? {})}`
		);
	}
	return data;
}

function filterFor(field, value) {
	return `${field} = "${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

async function findOne(collection, filter) {
	const params = new URLSearchParams({ filter, perPage: '1' });
	const data = await api('GET', `/api/collections/${collection}/records?${params}`);
	return data.items[0] ?? null;
}

async function createRecord(collection, payload) {
	const record = await api('POST', `/api/collections/${collection}/records`, payload);
	stats.created += 1;
	return record;
}

async function patchRecord(collection, id, payload) {
	const record = await api('PATCH', `/api/collections/${collection}/records/${id}`, payload);
	stats.updated += 1;
	return record;
}

async function upsertBySlug(collection, item, toPayload, managed) {
	const existing = await findOne(collection, filterFor('slug', item.slug));
	if (!existing) {
		return {
			record: await createRecord(collection, { ...toPayload(item), slug: item.slug }),
			isNew: true
		};
	}
	if (UPDATE) {
		const payload = {};
		for (const key of managed) {
			if (key in toPayload(item)) payload[key] = toPayload(item)[key];
		}
		return { record: await patchRecord(collection, existing.id, payload), isNew: false };
	}
	stats.skipped += 1;
	return { record: existing, isNew: false };
}

function escapeHtml(value) {
	return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function main() {
	const auth = await api('POST', '/api/collections/_superusers/auth-with-password', {
		identity: EMAIL,
		password: PASSWORD
	});
	token = auth.token;

	const collections = await api('GET', '/api/collections?perPage=100');
	const byName = Object.fromEntries(collections.items.map((c) => [c.name, c]));
	for (const name of [
		'districts',
		'ingredients',
		'festivals',
		'foods',
		'aliases',
		'preparation_steps'
	]) {
		if (!byName[name])
			throw new Error(`Collection "${name}" is missing. Run the PocketBase migrations first.`);
	}

	const districtIds = {};
	for (const district of districtsData) {
		const { record } = await upsertBySlug(
			'districts',
			district,
			(d) => ({
				name: d.name,
				region: d.region,
				lat: d.lat,
				lng: d.lng,
				accent: d.accent
			}),
			['name', 'region', 'lat', 'lng', 'accent']
		);
		districtIds[district.slug] = record.id;
	}

	const ingredientIds = {};
	for (const ingredient of ingredientsData) {
		const { record } = await upsertBySlug(
			'ingredients',
			ingredient,
			(i) => ({
				name: i.name,
				name_odia: i.name_odia,
				name_english: i.name_english,
				type: i.type,
				season: i.season,
				districts: i.districts.map((slug) => districtIds[slug]),
				note: i.note
			}),
			['name', 'name_odia', 'name_english', 'type', 'season', 'districts', 'note']
		);
		ingredientIds[ingredient.slug] = record.id;
	}

	const festivalIds = {};
	const festivalRecords = {};
	for (const festival of festivalsData) {
		const { record } = await upsertBySlug(
			'festivals',
			festival,
			(f) => ({
				name: f.name,
				timing: f.timing,
				description: f.description,
				districts: f.districts.map((slug) => districtIds[slug])
			}),
			['name', 'timing', 'description', 'districts']
		);
		festivalIds[festival.slug] = record.id;
		festivalRecords[festival.slug] = record;
	}

	const foodIds = {};
	for (const food of foodsData) {
		const basePayload = {
			name: food.name,
			name_odia: food.name_odia,
			category: food.category,
			short_description: food.short_description,
			description: food.description,
			significance: food.significance,
			districts: food.districts.map((slug) => districtIds[slug]),
			festivals: food.festivals.map((slug) => festivalIds[slug]),
			ingredients: food.ingredients.map((slug) => ingredientIds[slug]),
			featured: food.featured
		};
		let existing = await findOne('foods', filterFor('slug', food.slug));
		let record;
		if (!existing) {
			record = await createRecord('foods', {
				...basePayload,
				slug: food.slug,
				status: 'draft'
			});
		} else if (UPDATE) {
			record = await patchRecord('foods', existing.id, basePayload);
		} else {
			record = existing;
			stats.skipped += 1;
		}
		foodIds[food.slug] = record.id;

		const hasCover = Array.isArray(record.cover) ? record.cover.length > 0 : Boolean(record.cover);
		if (!hasCover || REPLACE_COVERS) {
			const coverPath = path.join(HERE, 'media', 'foods', food.cover);
			const form = new FormData();
			const bytes = fs.readFileSync(coverPath);
			form.append('cover', new Blob([bytes], { type: 'image/png' }), food.cover);
			record = await api('PATCH', `/api/collections/foods/records/${record.id}`, form);
			stats.covers += 1;
		}

		for (const alias of food.aliases) {
			const filter = `${filterFor('food', record.id)} && ${filterFor('name', alias.name)}`;
			const existingAlias = await findOne('aliases', filter);
			const aliasPayload = {
				food: record.id,
				name: alias.name,
				name_odia: alias.name_odia,
				districts: alias.districts.map((slug) => districtIds[slug]),
				note: alias.note
			};
			if (alias.region) aliasPayload.region = alias.region;
			if (!existingAlias) {
				await createRecord('aliases', aliasPayload);
			} else if (UPDATE) {
				await patchRecord('aliases', existingAlias.id, aliasPayload);
			} else {
				stats.skipped += 1;
			}
		}

		for (const [index, instruction] of food.steps.entries()) {
			const stepNumber = index + 1;
			const filter = `${filterFor('food', record.id)} && step_number = ${stepNumber}`;
			const existingStep = await findOne('preparation_steps', filter);
			const stepPayload = {
				food: record.id,
				step_number: stepNumber,
				instruction: `<p>${escapeHtml(instruction)}</p>`
			};
			if (!existingStep) {
				await createRecord('preparation_steps', stepPayload);
			} else if (UPDATE) {
				await patchRecord('preparation_steps', existingStep.id, stepPayload);
			} else {
				stats.skipped += 1;
			}
		}
	}

	for (const ingredient of ingredientsData) {
		const record = await api(
			'GET',
			`/api/collections/ingredients/records/${ingredientIds[ingredient.slug]}`
		);
		const expected = new Set(record.foods ?? []);
		for (const food of foodsData) {
			if (food.ingredients.includes(ingredient.slug)) expected.add(foodIds[food.slug]);
		}
		const merged = [...expected];
		if (merged.length !== (record.foods ?? []).length) {
			await patchRecord('ingredients', record.id, { foods: merged });
		}
	}

	for (const festival of festivalsData) {
		const record = festivalRecords[festival.slug];
		const expected = new Set(record.foods ?? []);
		for (const food of foodsData) {
			if (food.festivals.includes(festival.slug)) expected.add(foodIds[food.slug]);
		}
		const merged = [...expected];
		if (merged.length !== (record.foods ?? []).length) {
			await patchRecord('festivals', record.id, { foods: merged });
		}
	}

	console.log(
		`Seed complete: ${stats.created} created, ${stats.updated} updated, ${stats.skipped} skipped, ${stats.covers} covers uploaded.`
	);
}

main().catch((error) => {
	console.error(error.message);
	process.exit(1);
});
