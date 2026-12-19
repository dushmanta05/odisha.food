import type { District, Festival, Food, Ingredient, SiteData } from './normalize';

export function bySlug<T extends { slug: string }>(items: T[]): Map<string, T> {
	return new Map(items.map((item) => [item.slug, item]));
}

export function resolveSlugs<T extends { slug: string }>(
	slugs: string[],
	lookup: Map<string, T>
): T[] {
	return slugs.map((slug) => lookup.get(slug)).filter((item): item is T => Boolean(item));
}

export function foodsByCategory(foods: Food[], category: Food['category']): Food[] {
	return foods.filter((food) => food.category === category);
}

export function featuredFoods(foods: Food[], limit = 6): Food[] {
	const featured = foods.filter((food) => food.featured);
	const rest = foods.filter((food) => !food.featured);
	return [...featured, ...rest].slice(0, limit);
}

export function foodsForDistrict(data: SiteData, districtSlug: string): Food[] {
	return data.foods.filter((food) => food.districtSlugs.includes(districtSlug));
}

export function ingredientsForDistrict(data: SiteData, districtSlug: string): Ingredient[] {
	return data.ingredients.filter((ingredient) => ingredient.districtSlugs.includes(districtSlug));
}

export function festivalsForDistrict(data: SiteData, districtSlug: string): Festival[] {
	return data.festivals.filter((festival) => festival.districtSlugs.includes(districtSlug));
}

export function relatedFoods(data: SiteData, food: Food, limit = 4): Food[] {
	const scored = data.foods
		.filter((candidate) => candidate.slug !== food.slug)
		.map((candidate) => {
			let score = 0;
			if (candidate.category === food.category) score += 2;
			score += candidate.districtSlugs.filter((slug) => food.districtSlugs.includes(slug)).length;
			score += candidate.festivalSlugs.filter((slug) => food.festivalSlugs.includes(slug)).length;
			score += candidate.ingredientSlugs.filter((slug) =>
				food.ingredientSlugs.includes(slug)
			).length;
			return { candidate, score };
		})
		.filter((entry) => entry.score > 0)
		.sort((a, b) => b.score - a.score || a.candidate.name.localeCompare(b.candidate.name));
	return scored.slice(0, limit).map((entry) => entry.candidate);
}

export function foodsForIngredient(data: SiteData, ingredient: Ingredient): Food[] {
	const foodsBySlug = bySlug(data.foods);
	return resolveSlugs(ingredient.foodSlugs, foodsBySlug);
}

export function foodsForFestival(data: SiteData, festival: Festival): Food[] {
	const foodsBySlug = bySlug(data.foods);
	return resolveSlugs(festival.foodSlugs, foodsBySlug);
}

export function districtName(districts: Map<string, District>, slug: string): string {
	return districts.get(slug)?.name ?? slug;
}
