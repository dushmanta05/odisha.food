import { z } from 'zod';
import {
	CATEGORIES,
	INGREDIENT_TYPES,
	REGIONS,
	type FoodCategory,
	type IngredientType,
	type Region
} from './labels';
import { mediaRef } from './media';

export interface SiteData {
	districts: District[];
	foods: Food[];
	ingredients: Ingredient[];
	festivals: Festival[];
}

export interface District {
	id: string;
	slug: string;
	name: string;
	region: Region;
	introHtml: string;
	hero: string | null;
	lat: number | null;
	lng: number | null;
	accent: string;
}

export interface FoodAlias {
	name: string;
	nameOdia: string;
	region: Region | null;
	note: string;
	districtSlugs: string[];
}

export interface PreparationStep {
	number: number;
	instructionHtml: string;
	image: string | null;
}

export interface Food {
	id: string;
	slug: string;
	name: string;
	nameOdia: string;
	category: FoodCategory;
	shortDescription: string;
	descriptionHtml: string;
	significanceHtml: string;
	cover: string | null;
	gallery: string[];
	districtSlugs: string[];
	festivalSlugs: string[];
	ingredientSlugs: string[];
	sourcesHtml: string;
	featured: boolean;
	credit: string;
	aliases: FoodAlias[];
	steps: PreparationStep[];
}

export interface Ingredient {
	id: string;
	slug: string;
	name: string;
	nameOdia: string;
	nameEnglish: string;
	type: IngredientType;
	season: string;
	noteHtml: string;
	districtSlugs: string[];
	foodSlugs: string[];
}

export interface Festival {
	id: string;
	slug: string;
	name: string;
	timing: string;
	descriptionHtml: string;
	districtSlugs: string[];
	foodSlugs: string[];
}

export interface RawCollections {
	districts: unknown[];
	ingredients: unknown[];
	festivals: unknown[];
	foods: unknown[];
	aliases: unknown[];
	preparation_steps: unknown[];
}

const text = z
	.string()
	.nullish()
	.transform((value) => value ?? '');
const bool = z
	.boolean()
	.nullish()
	.transform((value) => value ?? false);
const fileValue = z.union([z.string(), z.array(z.string()), z.null()]).optional();
const idList = z
	.union([z.array(z.string()), z.string(), z.null()])
	.nullish()
	.transform((value) => (Array.isArray(value) ? value : value ? [value] : []));

const baseRecord = {
	id: z.string().min(1),
	collectionId: z.string().min(1)
};

const rawDistrictSchema = z.object({
	...baseRecord,
	name: z.string().min(1),
	slug: z.string().min(1),
	region: z.enum(REGIONS),
	intro: text,
	hero: fileValue,
	lat: z.number().nullish(),
	lng: z.number().nullish(),
	accent: text
});

const rawIngredientSchema = z.object({
	...baseRecord,
	name: z.string().min(1),
	name_odia: text,
	name_english: text,
	slug: z.string().min(1),
	type: z.enum(INGREDIENT_TYPES),
	season: text,
	note: text,
	districts: idList,
	foods: idList
});

const rawFestivalSchema = z.object({
	...baseRecord,
	name: z.string().min(1),
	slug: z.string().min(1),
	timing: text,
	description: text,
	districts: idList,
	foods: idList
});

const rawFoodSchema = z.object({
	...baseRecord,
	name: z.string().min(1),
	name_odia: text,
	slug: z.string().min(1),
	category: z.enum(CATEGORIES),
	short_description: text,
	description: text,
	significance: text,
	cover: fileValue,
	gallery: fileValue,
	districts: idList,
	festivals: idList,
	ingredients: idList,
	sources: text,
	status: z.string(),
	featured: bool,
	credit: text
});

const rawAliasSchema = z.object({
	...baseRecord,
	food: idList,
	name: z.string().min(1),
	name_odia: text,
	districts: idList,
	region: z
		.union([z.enum(REGIONS), z.literal(''), z.null()])
		.nullish()
		.transform((value) => (value ? value : null)),
	note: text
});

const rawStepSchema = z.object({
	...baseRecord,
	food: idList,
	step_number: z.number(),
	instruction: text,
	image: fileValue
});

function firstFile(value: unknown): string | null {
	if (typeof value === 'string') return value || null;
	if (Array.isArray(value)) {
		const first = value.find((item): item is string => typeof item === 'string' && item.length > 0);
		return first ?? null;
	}
	return null;
}

function fileList(value: unknown): string[] {
	if (typeof value === 'string') return value ? [value] : [];
	if (Array.isArray(value)) {
		return value.filter((item): item is string => typeof item === 'string' && item.length > 0);
	}
	return [];
}

export function normalizeRaw(raw: RawCollections): SiteData {
	const parsedDistricts = raw.districts.map((item) => rawDistrictSchema.parse(item));
	const districts: District[] = parsedDistricts.map((record) => ({
		id: record.id,
		slug: record.slug,
		name: record.name,
		region: record.region,
		introHtml: record.intro,
		hero: mediaRef(record.collectionId, record.id, firstFile(record.hero)),
		lat: record.lat ?? null,
		lng: record.lng ?? null,
		accent: record.accent
	}));
	const districtById = new Map(
		parsedDistricts.map((record, index) => [record.id, districts[index]])
	);

	const parsedIngredients = raw.ingredients.map((item) => rawIngredientSchema.parse(item));
	const parsedFestivals = raw.festivals.map((item) => rawFestivalSchema.parse(item));
	const parsedFoods = raw.foods.map((item) => rawFoodSchema.parse(item));

	const publishedFoodRecords = parsedFoods.filter((record) => record.status === 'published');
	const foodIdToSlug = new Map(publishedFoodRecords.map((record) => [record.id, record.slug]));

	const slugsFromIds = (ids: string[], lookup: Map<string, { slug: string }>): string[] =>
		ids.map((id) => lookup.get(id)?.slug).filter((slug): slug is string => Boolean(slug));

	const ingredients: Ingredient[] = parsedIngredients.map((record) => ({
		id: record.id,
		slug: record.slug,
		name: record.name,
		nameOdia: record.name_odia,
		nameEnglish: record.name_english,
		type: record.type,
		season: record.season,
		noteHtml: record.note,
		districtSlugs: slugsFromIds(record.districts, districtById),
		foodSlugs: record.foods
			.map((id) => foodIdToSlug.get(id))
			.filter((slug): slug is string => Boolean(slug))
			.sort((a, b) => a.localeCompare(b))
	}));

	const ingredientById = new Map(
		parsedIngredients.map((record, index) => [record.id, ingredients[index]])
	);
	const festivalById = new Map(parsedFestivals.map((record) => [record.id, record.slug]));
	const foodById = new Map(publishedFoodRecords.map((record) => [record.id, record.slug]));
	const slugById = (ids: string[], lookup: Map<string, string>): string[] =>
		ids.map((id) => lookup.get(id)).filter((slug): slug is string => Boolean(slug));

	const festivals: Festival[] = parsedFestivals.map((record) => ({
		id: record.id,
		slug: record.slug,
		name: record.name,
		timing: record.timing,
		descriptionHtml: record.description,
		districtSlugs: slugsFromIds(record.districts, districtById),
		foodSlugs: record.foods
			.map((id) => foodIdToSlug.get(id))
			.filter((slug): slug is string => Boolean(slug))
			.sort((a, b) => a.localeCompare(b))
	}));

	const aliasesByFood = new Map<string, FoodAlias[]>();
	for (const item of raw.aliases) {
		const record = rawAliasSchema.parse(item);
		const foodId = record.food[0];
		if (!foodId || !foodById.has(foodId)) continue;
		const list = aliasesByFood.get(foodId) ?? [];
		list.push({
			name: record.name,
			nameOdia: record.name_odia,
			region: record.region,
			note: record.note,
			districtSlugs: slugsFromIds(record.districts, districtById)
		});
		aliasesByFood.set(foodId, list);
	}

	const stepsByFood = new Map<string, PreparationStep[]>();
	for (const item of raw.preparation_steps) {
		const record = rawStepSchema.parse(item);
		const foodId = record.food[0];
		if (!foodId || !foodById.has(foodId)) continue;
		const list = stepsByFood.get(foodId) ?? [];
		list.push({
			number: record.step_number,
			instructionHtml: record.instruction,
			image: mediaRef(record.collectionId, record.id, firstFile(record.image))
		});
		stepsByFood.set(foodId, list);
	}

	const foods: Food[] = publishedFoodRecords.map((record) => ({
		id: record.id,
		slug: record.slug,
		name: record.name,
		nameOdia: record.name_odia,
		category: record.category,
		shortDescription: record.short_description,
		descriptionHtml: record.description,
		significanceHtml: record.significance,
		cover: mediaRef(record.collectionId, record.id, firstFile(record.cover)),
		gallery: fileList(record.gallery)
			.map((filename) => mediaRef(record.collectionId, record.id, filename))
			.filter((path): path is string => Boolean(path)),
		districtSlugs: slugsFromIds(record.districts, districtById),
		festivalSlugs: slugById(record.festivals, festivalById),
		ingredientSlugs: slugsFromIds(record.ingredients, ingredientById),
		sourcesHtml: record.sources,
		featured: record.featured,
		credit: record.credit,
		aliases: (aliasesByFood.get(record.id) ?? []).sort((a, b) => a.name.localeCompare(b.name)),
		steps: (stepsByFood.get(record.id) ?? []).sort((a, b) => a.number - b.number)
	}));

	const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name);

	return {
		districts: districts.sort(byName),
		foods: foods.sort(byName),
		ingredients: ingredients.sort(byName),
		festivals: festivals.sort(byName)
	};
}
