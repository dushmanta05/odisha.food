import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (file) => JSON.parse(fs.readFileSync(path.join(HERE, 'data', file), 'utf8'));

const districts = read('districts.json');
const ingredients = read('ingredients.json');
const festivals = read('festivals.json');
const foods = read('foods.json');

const REGIONS = new Set(['coastal', 'northern', 'southern', 'kbk', 'western']);
const CATEGORIES = new Set([
	'sweet',
	'snack',
	'main',
	'rice',
	'dal',
	'drink',
	'pickle',
	'festive',
	'tribal'
]);
const INGREDIENT_TYPES = new Set([
	'grain',
	'vegetable',
	'fruit',
	'spice',
	'dairy',
	'seafood',
	'other'
]);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ODIA = /[\u0B00-\u0B7F]/;

const districtSlugs = new Set(districts.map((d) => d.slug));
const ingredientSlugs = new Set(ingredients.map((i) => i.slug));
const festivalSlugs = new Set(festivals.map((f) => f.slug));
const foodSlugs = new Set(foods.map((f) => f.slug));

function assertUnique(list, key, label) {
	const seen = new Set();
	for (const item of list) {
		assert.ok(!seen.has(item[key]), `${label} duplicate ${key}: ${item[key]}`);
		seen.add(item[key]);
	}
}

function assertDistrictRefs(slugs, label) {
	assert.ok(Array.isArray(slugs), `${label}: districts must be an array`);
	assert.equal(new Set(slugs).size, slugs.length, `${label}: duplicate district refs`);
	for (const slug of slugs)
		assert.ok(districtSlugs.has(slug), `${label}: unknown district ${slug}`);
}

test('districts cover all 30 districts with unique slugs and valid coordinates', () => {
	assert.equal(districts.length, 30);
	assertUnique(districts, 'slug', 'districts');
	assertUnique(districts, 'name', 'districts');
	const expectedNames = [
		'Angul',
		'Balangir',
		'Balasore',
		'Bargarh',
		'Bhadrak',
		'Boudh',
		'Cuttack',
		'Deogarh',
		'Dhenkanal',
		'Gajapati',
		'Ganjam',
		'Jagatsinghpur',
		'Jajpur',
		'Jharsuguda',
		'Kalahandi',
		'Kandhamal',
		'Kendrapara',
		'Kendujhar',
		'Khordha',
		'Koraput',
		'Malkangiri',
		'Mayurbhanj',
		'Nabarangpur',
		'Nayagarh',
		'Nuapada',
		'Puri',
		'Rayagada',
		'Sambalpur',
		'Subarnapur',
		'Sundargarh'
	];
	assert.deepEqual(districts.map((d) => d.name).sort(), expectedNames.sort());
	for (const district of districts) {
		assert.match(district.slug, SLUG);
		assert.ok(REGIONS.has(district.region), `bad region for ${district.name}`);
		assert.ok(
			district.lat >= 17 && district.lat <= 23,
			`lat out of Odisha range for ${district.name}`
		);
		assert.ok(
			district.lng >= 81 && district.lng <= 88,
			`lng out of Odisha range for ${district.name}`
		);
		assert.match(district.accent, /^#[0-9a-f]{6}$/);
	}
});

test('ingredients have valid metadata and references', () => {
	assertUnique(ingredients, 'slug', 'ingredients');
	for (const ingredient of ingredients) {
		assert.match(ingredient.slug, SLUG);
		assert.ok(ingredient.name.length > 0);
		assert.match(ingredient.name_odia, ODIA, `${ingredient.slug}: missing Odia name`);
		assert.ok(ingredient.name_english.length > 0);
		assert.ok(INGREDIENT_TYPES.has(ingredient.type), `${ingredient.slug}: bad type`);
		assert.ok(ingredient.note.length > 0);
		assertDistrictRefs(ingredient.districts, `ingredient ${ingredient.slug}`);
	}
});

test('festivals and their food links are consistent', () => {
	assertUnique(festivals, 'slug', 'festivals');
	for (const festival of festivals) {
		assert.match(festival.slug, SLUG);
		assert.ok(festival.name.length > 0);
		assert.ok(festival.timing.length > 0);
		assert.ok(festival.description.length > 0);
		assertDistrictRefs(festival.districts, `festival ${festival.slug}`);
		assert.equal(new Set(festival.foods).size, festival.foods.length);
		for (const foodSlug of festival.foods) {
			assert.ok(foodSlugs.has(foodSlug), `festival ${festival.slug}: unknown food ${foodSlug}`);
			const food = foods.find((f) => f.slug === foodSlug);
			assert.ok(
				food.festivals.includes(festival.slug),
				`festival ${festival.slug} lists ${foodSlug} but the food does not list the festival`
			);
		}
	}
});

test('foods pass the published-content minimum once status is set and covers exist', () => {
	assertUnique(foods, 'slug', 'foods');
	assertUnique(foods, 'cover', 'foods');
	const coversDir = path.join(HERE, 'media', 'foods');
	for (const food of foods) {
		assert.match(food.slug, SLUG);
		assert.ok(food.name.length > 0);
		assert.match(food.name_odia, ODIA, `${food.slug}: missing Odia name`);
		assert.ok(CATEGORIES.has(food.category), `${food.slug}: bad category`);
		for (const field of ['short_description', 'description', 'significance']) {
			assert.ok(food[field] && food[field].length > 0, `${food.slug}: missing ${field}`);
		}
		assertDistrictRefs(food.districts, `food ${food.slug}`);
		assert.ok(food.districts.length >= 1, `${food.slug}: needs at least one district`);
		assert.equal(new Set(food.festivals).size, food.festivals.length);
		for (const festivalSlug of food.festivals) {
			assert.ok(festivalSlugs.has(festivalSlug), `${food.slug}: unknown festival ${festivalSlug}`);
			const festival = festivals.find((f) => f.slug === festivalSlug);
			assert.ok(festival.foods.includes(food.slug), `${food.slug}: festival link not mirrored`);
		}
		assert.equal(new Set(food.ingredients).size, food.ingredients.length);
		for (const ingredientSlug of food.ingredients) {
			assert.ok(
				ingredientSlugs.has(ingredientSlug),
				`${food.slug}: unknown ingredient ${ingredientSlug}`
			);
		}
		assert.equal(typeof food.featured, 'boolean');
		assert.ok(
			Array.isArray(food.steps) && food.steps.length >= 3,
			`${food.slug}: needs at least 3 steps`
		);
		for (const step of food.steps) assert.ok(step.length > 0);
		assertUnique(food.aliases, 'name', `aliases of ${food.slug}`);
		for (const alias of food.aliases) {
			assert.ok(alias.name.length > 0);
			assert.match(alias.name_odia, ODIA, `${food.slug} alias ${alias.name}: missing Odia script`);
			assertDistrictRefs(alias.districts, `alias ${alias.name}`);
			assert.ok(
				alias.region === '' || REGIONS.has(alias.region),
				`alias ${alias.name}: bad region`
			);
			assert.ok(alias.note.length > 0);
		}
		const coverPath = path.join(coversDir, food.cover);
		assert.ok(fs.existsSync(coverPath), `${food.slug}: missing cover ${food.cover}`);
		const bytes = fs.readFileSync(coverPath).subarray(0, 8);
		assert.deepEqual(
			[...bytes],
			[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
			`${food.slug}: cover is not PNG`
		);
	}
});
