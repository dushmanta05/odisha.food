import { describe, expect, it } from 'vitest';
import { normalizeRaw, type RawCollections } from '../src/lib/normalize';

const collections = {
	districts: 'pbc_districts',
	ingredients: 'pbc_ingredients',
	festivals: 'pbc_festivals',
	foods: 'pbc_foods',
	aliases: 'pbc_aliases',
	steps: 'pbc_steps'
};

function fixture(): RawCollections {
	return {
		districts: [
			{
				id: 'd1',
				collectionId: collections.districts,
				name: 'Puri',
				slug: 'puri',
				region: 'coastal',
				intro: '<p>Coastal district</p>',
				hero: 'hero.png',
				lat: 19.81,
				lng: 85.83,
				accent: '#b85c38'
			},
			{
				id: 'd2',
				collectionId: collections.districts,
				name: 'Nayagarh',
				slug: 'nayagarh',
				region: 'southern',
				lat: 20.13,
				lng: 85.1,
				accent: '#4f6d4a'
			}
		],
		ingredients: [
			{
				id: 'i1',
				collectionId: collections.ingredients,
				name: 'Chhena',
				name_odia: 'ଛେନା',
				name_english: 'Fresh cottage cheese',
				slug: 'chhena',
				type: 'dairy',
				season: 'Year-round',
				note: '<p>Fresh cheese</p>',
				districts: ['d1'],
				foods: ['f1', 'draft']
			},
			{
				id: 'i2',
				collectionId: collections.ingredients,
				name: 'Kakharu',
				name_odia: 'କାଖାରୁ',
				name_english: 'Pumpkin',
				slug: 'kakharu',
				type: 'vegetable',
				districts: [],
				foods: []
			}
		],
		festivals: [
			{
				id: 'fe1',
				collectionId: collections.festivals,
				name: 'Rath Yatra',
				slug: 'rath-yatra',
				timing: 'Ashadha',
				description: '<p>Chariot festival</p>',
				districts: ['d1'],
				foods: ['f1', 'draft']
			}
		],
		foods: [
			{
				id: 'f1',
				collectionId: collections.foods,
				name: 'Rasagola',
				name_odia: 'ରସଗୋଲା',
				slug: 'rasagola',
				category: 'sweet',
				short_description: 'Soft chhena balls in syrup.',
				description: '<p>Longer description.</p>',
				significance: '<p>Temple prasad.</p>',
				cover: 'cover.png',
				gallery: ['g1.png', 'g2.png'],
				districts: ['d1'],
				festivals: ['fe1'],
				ingredients: ['i1'],
				sources: '<p>Source</p>',
				status: 'published',
				featured: true,
				credit: ''
			},
			{
				id: 'draft',
				collectionId: collections.foods,
				name: 'Draft Dish',
				slug: 'draft-dish',
				category: 'sweet',
				status: 'draft',
				districts: ['d1']
			}
		],
		aliases: [
			{
				id: 'a1',
				collectionId: collections.aliases,
				food: 'f1',
				name: 'Rasgulla',
				name_odia: 'ରସଗୋଲା',
				districts: [],
				region: '',
				note: 'Common spelling'
			},
			{
				id: 'a2',
				collectionId: collections.aliases,
				food: 'draft',
				name: 'Draft Alias',
				districts: [],
				region: '',
				note: ''
			}
		],
		preparation_steps: [
			{
				id: 's2',
				collectionId: collections.steps,
				food: 'f1',
				step_number: 2,
				instruction: '<p>Boil in syrup.</p>',
				image: ''
			},
			{
				id: 's1',
				collectionId: collections.steps,
				food: 'f1',
				step_number: 1,
				instruction: '<p>Roll balls.</p>',
				image: 'step.png'
			},
			{
				id: 's3',
				collectionId: collections.steps,
				food: 'draft',
				step_number: 1,
				instruction: '<p>Hidden.</p>'
			}
		]
	};
}

describe('normalizeRaw', () => {
	const data = normalizeRaw(fixture());

	it('keeps only published foods and sorts everything deterministically', () => {
		expect(data.foods.map((food) => food.slug)).toEqual(['rasagola']);
		expect(data.districts.map((district) => district.slug)).toEqual(['nayagarh', 'puri']);
		expect(data.ingredients.map((ingredient) => ingredient.slug)).toEqual(['chhena', 'kakharu']);
	});

	it('resolves relation ids to slugs only for published records', () => {
		const food = data.foods[0];
		expect(food.districtSlugs).toEqual(['puri']);
		expect(food.festivalSlugs).toEqual(['rath-yatra']);
		expect(food.ingredientSlugs).toEqual(['chhena']);
		expect(data.ingredients[0].foodSlugs).toEqual(['rasagola']);
		expect(data.festivals[0].foodSlugs).toEqual(['rasagola']);
	});

	it('attaches sorted aliases and steps only to published foods', () => {
		const food = data.foods[0];
		expect(food.aliases).toHaveLength(1);
		expect(food.aliases[0]).toMatchObject({
			name: 'Rasgulla',
			region: null,
			note: 'Common spelling'
		});
		expect(food.steps.map((step) => step.number)).toEqual([1, 2]);
		expect(food.steps[0].image).toBe(`${collections.steps}/s1/step.png`);
		expect(food.steps[1].image).toBeNull();
	});

	it('builds relative media references without a hostname', () => {
		const food = data.foods[0];
		expect(food.cover).toBe(`${collections.foods}/f1/cover.png`);
		expect(food.gallery).toEqual([
			`${collections.foods}/f1/g1.png`,
			`${collections.foods}/f1/g2.png`
		]);
		expect(data.districts.find((district) => district.slug === 'puri')?.hero).toBe(
			`${collections.districts}/d1/hero.png`
		);
	});

	it('rejects malformed records at the boundary', () => {
		const broken = fixture();
		(broken.districts[0] as Record<string, unknown>).region = 'not-a-region';
		expect(() => normalizeRaw(broken)).toThrow();
	});
});
