import { describe, expect, it } from 'vitest';
import { relatedFoods } from '../src/lib/content';
import type { Food, SiteData } from '../src/lib/normalize';

function food(overrides: Partial<Food> & Pick<Food, 'slug' | 'name' | 'category'>): Food {
	return {
		id: overrides.slug,
		nameOdia: '',
		shortDescription: '',
		descriptionHtml: '',
		significanceHtml: '',
		cover: null,
		gallery: [],
		districtSlugs: [],
		festivalSlugs: [],
		ingredientSlugs: [],
		sourcesHtml: '',
		featured: false,
		credit: '',
		aliases: [],
		steps: [],
		...overrides
	};
}

const data = {
	districts: [],
	ingredients: [],
	festivals: [],
	foods: [
		food({
			slug: 'poda',
			name: 'Chhena Poda',
			category: 'sweet',
			ingredientSlugs: ['chhena'],
			districtSlugs: ['nayagarh']
		}),
		food({
			slug: 'rasagola',
			name: 'Rasagola',
			category: 'sweet',
			ingredientSlugs: ['chhena'],
			districtSlugs: ['puri']
		}),
		food({
			slug: 'rasabali',
			name: 'Rasabali',
			category: 'sweet',
			ingredientSlugs: ['chhena'],
			districtSlugs: ['kendrapara']
		}),
		food({
			slug: 'dalma',
			name: 'Dalma',
			category: 'dal',
			ingredientSlugs: ['kakharu'],
			districtSlugs: ['puri']
		}),
		food({ slug: 'unrelated', name: 'Unrelated', category: 'main', districtSlugs: ['koraput'] })
	]
} satisfies SiteData;

describe('relatedFoods', () => {
	it('excludes the current food and unrelated entries', () => {
		const current = data.foods[0];
		const related = relatedFoods(data, current, 5);
		expect(related.map((item) => item.slug)).not.toContain('poda');
		expect(related.map((item) => item.slug)).not.toContain('unrelated');
	});

	it('ranks shared ingredients and districts and respects the limit', () => {
		const current = food({
			slug: 'current',
			name: 'Current',
			category: 'main',
			districtSlugs: ['puri'],
			ingredientSlugs: []
		});
		const related = relatedFoods({ ...data, foods: [...data.foods, current] }, current, 2);
		expect(related).toHaveLength(2);
		expect(related.map((item) => item.slug)).toContain('dalma');
	});
});
