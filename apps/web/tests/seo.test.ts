import { describe, expect, it } from 'vitest';
import { mediaRef, mediaUrl } from '../src/lib/media';
import {
	breadcrumbSchema,
	metaDescription,
	recipeSchema,
	serializeJsonLd,
	stripHtml,
	truncate
} from '../src/lib/seo';
import type { Food } from '../src/lib/normalize';

const food: Food = {
	id: 'f1',
	slug: 'rasagola',
	name: 'Rasagola',
	nameOdia: 'ରସଗୋଲା',
	category: 'sweet',
	shortDescription: 'Soft chhena balls in syrup.',
	descriptionHtml: '<p>Odisha rasagola is made from <strong>chhena</strong>.</p>',
	significanceHtml: '<p>Temple prasad.</p>',
	cover: 'pbc_foods/f1/cover.png',
	gallery: [],
	districtSlugs: ['puri'],
	festivalSlugs: ['rath-yatra'],
	ingredientSlugs: ['chhena'],
	sourcesHtml: '',
	featured: true,
	credit: '',
	aliases: [{ name: 'Rasgulla', nameOdia: '', region: null, note: '', districtSlugs: [] }],
	steps: [
		{ number: 1, instructionHtml: '<p>Roll the balls.</p>', image: null },
		{ number: 2, instructionHtml: '<p>Simmer in syrup.</p>', image: null }
	]
};

describe('media helpers', () => {
	it('joins relative media refs onto the configured base', () => {
		expect(mediaUrl('pbc_foods/f1/cover.png')).toBe('/api/files/pbc_foods/f1/cover.png');
		expect(mediaUrl(null)).toBeNull();
	});

	it('encodes each media path segment', () => {
		expect(mediaRef('pbc foods', 'f1', 'a b.png')).toBe('pbc%20foods/f1/a%20b.png');
	});
});

describe('seo helpers', () => {
	it('strips html and entities for plain-text metadata', () => {
		expect(stripHtml('<p>Chhena &amp; jaggery</p><p>Second&nbsp;line</p>')).toBe(
			'Chhena & jaggery Second line'
		);
	});

	it('truncates at a word boundary with an ellipsis', () => {
		const result = truncate('one two three four five six seven eight nine ten', 24);
		expect(result.endsWith('…')).toBe(true);
		expect(result.length).toBeLessThanOrEqual(24);
		expect(result).not.toMatch(/ …/);
	});

	it('builds descriptions with a fallback', () => {
		expect(metaDescription('', null)).toMatch(/^A living atlas of Odia cuisine/);
	});

	it('builds Recipe json-ld with instructions, ingredients and aliases', () => {
		const schema = recipeSchema(food, {
			site: 'https://odisha.food',
			image: 'https://odisha.food/img.png',
			ingredients: ['Chhena'],
			aliases: ['Rasgulla']
		}) as Record<string, unknown>;
		expect(schema['@type']).toBe('Recipe');
		expect(schema.recipeCuisine).toBe('Odia');
		expect(schema.recipeCategory).toBe('Sweets');
		expect(schema.recipeIngredient).toEqual(['Chhena']);
		expect(schema.url).toBe('https://odisha.food/foods/rasagola/');
		expect(schema.recipeInstructions).toEqual([
			{ '@type': 'HowToStep', position: 1, text: 'Roll the balls.' },
			{ '@type': 'HowToStep', position: 2, text: 'Simmer in syrup.' }
		]);
		expect(schema.keywords).toContain('Rasgulla');
	});

	it('builds breadcrumb lists with absolute URLs', () => {
		const schema = breadcrumbSchema(
			[
				{ name: 'Home', path: '/' },
				{ name: 'Foods', path: '/foods/' }
			],
			'https://odisha.food'
		);
		expect(schema.itemListElement).toEqual([
			{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://odisha.food/' },
			{ '@type': 'ListItem', position: 2, name: 'Foods', item: 'https://odisha.food/foods/' }
		]);
	});

	it('escapes angle brackets in serialized json-ld', () => {
		expect(serializeJsonLd({ text: '</script>' })).not.toContain('</script>');
	});
});
