import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
	const base = (site ?? new URL('https://odisha.food')).toString().replace(/\/+$/, '');
	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n\t<url>\n\t\t<loc>${base}/</loc>\n\t</url>\n</urlset>\n`;
	return new Response(body, {
		headers: { 'Content-Type': 'application/xml; charset=utf-8' }
	});
};
