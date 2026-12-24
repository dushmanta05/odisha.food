import { CATEGORY_LABELS, REGION_LABELS } from './labels';
import type { Festival, Food, Ingredient } from './normalize';
import { AUTHOR, BRAND_INSTAGRAM } from './site';
import { paths } from './urls';

export const SITE_NAME = 'Odisha Food';
export const DEFAULT_DESCRIPTION =
	'A living atlas of Odia cuisine: iconic dishes and sweets, local names, ingredients, districts, festivals and how they are prepared.';

export function stripHtml(html: string | null | undefined): string {
	if (!html) return '';
	return html
		.replace(/<[^>]*>/g, ' ')
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/\s+/g, ' ')
		.trim();
}

export function truncate(text: string, max = 158): string {
	const clean = text.replace(/\s+/g, ' ').trim();
	if (clean.length <= max) return clean;
	const cut = clean.slice(0, max - 1);
	const lastSpace = cut.lastIndexOf(' ');
	return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function metaDescription(...parts: (string | null | undefined)[]): string {
	const text = parts.filter(Boolean).join(' ').trim();
	return truncate(text || DEFAULT_DESCRIPTION);
}

export interface Crumb {
	name: string;
	path: string;
}

export function breadcrumbSchema(items: Crumb[], site: URL | string | undefined) {
	const base = new URL(site ? site.toString() : 'https://odisha.food');
	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: items.map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.name,
			item: new URL(item.path, base).toString()
		}))
	};
}

export function organizationSchema(
	site: URL | string | undefined,
	description = DEFAULT_DESCRIPTION
) {
	const base = new URL(site ? site.toString() : 'https://odisha.food');
	return {
		'@context': 'https://schema.org',
		'@type': 'Organization',
		name: SITE_NAME,
		url: base.toString(),
		logo: new URL('/favicon.svg', base).toString(),
		description,
		founder: {
			'@type': 'Person',
			name: AUTHOR.name,
			url: AUTHOR.website
		},
		sameAs: [AUTHOR.website, BRAND_INSTAGRAM.url]
	};
}

export function websiteSchema(site: URL | string | undefined) {
	const base = new URL(site ? site.toString() : 'https://odisha.food');
	return {
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		name: SITE_NAME,
		url: base.toString(),
		description: DEFAULT_DESCRIPTION,
		inLanguage: 'en',
		potentialAction: {
			'@type': 'SearchAction',
			target: {
				'@type': 'EntryPoint',
				urlTemplate: new URL('/search/?q={search_term_string}', base).toString()
			},
			'query-input': 'required name=search_term_string'
		}
	};
}

export interface RecipeContext {
	site: URL | string | undefined;
	image: string | null;
	ingredients: string[];
	aliases: string[];
}

export function recipeSchema(food: Food, ctx: RecipeContext) {
	const base = new URL(ctx.site ? ctx.site.toString() : 'https://odisha.food');
	const schema: Record<string, unknown> = {
		'@context': 'https://schema.org',
		'@type': 'Recipe',
		name: food.name,
		alternateName: food.nameOdia || undefined,
		description: stripHtml(food.descriptionHtml) || food.shortDescription,
		url: new URL(paths.food(food.slug), base).toString(),
		mainEntityOfPage: new URL(paths.food(food.slug), base).toString(),
		recipeCategory: CATEGORY_LABELS[food.category],
		recipeCuisine: 'Odia',
		inLanguage: 'en',
		keywords: [food.name, ...ctx.aliases, ...ctx.ingredients].join(', '),
		author: { '@type': 'Organization', name: SITE_NAME },
		publisher: {
			'@type': 'Organization',
			name: SITE_NAME,
			logo: { '@type': 'ImageObject', url: new URL('/favicon.svg', base).toString() }
		}
	};
	if (ctx.image) schema.image = [ctx.image];
	if (ctx.ingredients.length > 0) schema.recipeIngredient = ctx.ingredients;
	if (food.steps.length > 0) {
		schema.recipeInstructions = food.steps.map((step) => ({
			'@type': 'HowToStep',
			position: step.number,
			text: stripHtml(step.instructionHtml)
		}));
	}
	return schema;
}

export interface ArticleContext {
	headline: string;
	description: string;
	path: string;
	site: URL | string | undefined;
	image?: string | null;
	section?: string;
	about?: string;
}

export function articleSchema(ctx: ArticleContext) {
	const base = new URL(ctx.site ? ctx.site.toString() : 'https://odisha.food');
	const url = new URL(ctx.path, base).toString();
	const schema: Record<string, unknown> = {
		'@context': 'https://schema.org',
		'@type': 'Article',
		headline: ctx.headline,
		description: ctx.description,
		url,
		mainEntityOfPage: url,
		inLanguage: 'en',
		articleSection: ctx.section,
		about: ctx.about,
		author: { '@type': 'Organization', name: SITE_NAME },
		publisher: {
			'@type': 'Organization',
			name: SITE_NAME,
			logo: { '@type': 'ImageObject', url: new URL('/favicon.svg', base).toString() }
		}
	};
	if (ctx.image) schema.image = [ctx.image];
	return schema;
}

export function ingredientArticleSchema(
	ingredient: Ingredient,
	ctx: Omit<ArticleContext, 'headline' | 'description' | 'path' | 'section' | 'about'>
) {
	return articleSchema({
		...ctx,
		headline: ingredient.name,
		description: metaDescription(ingredient.nameEnglish, stripHtml(ingredient.noteHtml)),
		path: paths.ingredient(ingredient.slug),
		section: 'Ingredients',
		about: ingredient.name
	});
}

export function festivalArticleSchema(
	festival: Festival,
	ctx: Omit<ArticleContext, 'headline' | 'description' | 'path' | 'section' | 'about'>
) {
	return articleSchema({
		...ctx,
		headline: festival.name,
		description: metaDescription(stripHtml(festival.descriptionHtml), festival.timing),
		path: paths.festival(festival.slug),
		section: 'Festivals',
		about: `${festival.name} foods`
	});
}

export const REGION_DESCRIPTION = (region: keyof typeof REGION_LABELS) => REGION_LABELS[region];

export function aboutPageSchema(site: URL | string | undefined) {
	const base = new URL(site ? site.toString() : 'https://odisha.food');
	return {
		'@context': 'https://schema.org',
		'@type': 'AboutPage',
		name: 'About Odisha Food',
		description:
			'Why Odisha Food exists, how entries are reviewed, and who keeps the atlas running.',
		url: new URL(paths.about(), base).toString(),
		inLanguage: 'en',
		mainEntity: {
			'@type': 'Person',
			name: AUTHOR.name,
			url: AUTHOR.website,
			email: AUTHOR.email
		}
	};
}

export function contactPageSchema(site: URL | string | undefined) {
	const base = new URL(site ? site.toString() : 'https://odisha.food');
	return {
		'@context': 'https://schema.org',
		'@type': 'ContactPage',
		name: 'Contact Odisha Food',
		description: 'Reach Dushmanta with corrections, sources, recipes, photographs or questions.',
		url: new URL(paths.contact(), base).toString(),
		inLanguage: 'en',
		mainEntity: {
			'@type': 'Person',
			name: AUTHOR.name,
			url: AUTHOR.website,
			email: AUTHOR.email
		}
	};
}

export function serializeJsonLd(value: unknown): string {
	return JSON.stringify(value).replace(/</g, '\\u003c');
}
