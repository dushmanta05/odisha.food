import type { APIRoute } from 'astro';
import { getSiteData } from '../lib/cms';
import { paths } from '../lib/urls';

function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
	const base = (site ?? new URL('https://odisha.food')).toString().replace(/\/+$/, '');
	const data = await getSiteData();
	const routePaths = [
		paths.home(),
		paths.foods(),
		...data.foods.map((food) => paths.food(food.slug)),
		paths.districts(),
		...data.districts.map((district) => paths.district(district.slug)),
		paths.ingredients(),
		...data.ingredients.map((ingredient) => paths.ingredient(ingredient.slug)),
		paths.festivals(),
		...data.festivals.map((festival) => paths.festival(festival.slug)),
		paths.about(),
		paths.contact()
	];
	const urls = [...new Set(routePaths)]
		.map((route) => `\t<url>\n\t\t<loc>${escapeXml(base + route)}</loc>\n\t</url>`)
		.join('\n');

	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
	return new Response(body, {
		headers: { 'Content-Type': 'application/xml; charset=utf-8' }
	});
};
