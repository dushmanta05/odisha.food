#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'apps/web/dist');
const SITE = (process.env.SITE_URL || 'https://odisha.food').replace(/\/+$/, '');
const HOLD =
	process.argv.includes('--hold') || (process.env.PUBLIC_LAUNCH_HOLD ?? '').trim() === '1';
const errors = [];

function fail(message) {
	errors.push(message);
}

function walk(dir) {
	const out = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) out.push(...walk(full));
		else out.push(full);
	}
	return out;
}

function routeForFile(file) {
	const relative = path.relative(DIST, file).split(path.sep).join('/');
	if (relative === 'index.html') return '/';
	if (relative === '404.html') return '/404.html';
	if (relative.endsWith('/index.html')) return `/${relative.slice(0, -'index.html'.length)}`;
	return `/${relative}`;
}

function existsForRoute(route) {
	const clean = route.split('#')[0].split('?')[0];
	if (!clean.startsWith('/')) return true;
	if (clean.startsWith('/api/files/') || clean === '/api' || clean.startsWith('/api/')) return true;
	const candidates = [];
	const target = path.join(DIST, clean);
	candidates.push(target);
	if (clean.endsWith('/')) candidates.push(path.join(target, 'index.html'));
	candidates.push(`${target}.html`);
	return candidates.some(
		(candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile()
	);
}

if (!fs.existsSync(DIST)) {
	console.error(`dist not found: ${DIST}`);
	process.exit(1);
}

const requiredFiles = [
	'index.html',
	'404.html',
	'sitemap.xml',
	'robots.txt',
	'og-default.png',
	'favicon.svg'
];
if (HOLD) requiredFiles.push('og-coming-soon.png');
if (!HOLD) requiredFiles.push('pagefind/pagefind.js');

for (const required of requiredFiles) {
	if (!fs.existsSync(path.join(DIST, required))) fail(`missing required build output: ${required}`);
}

const htmlFiles = walk(DIST).filter((file) => file.endsWith('.html'));
let linkedChecks = 0;
let jsonLdCount = 0;

for (const file of htmlFiles) {
	const relative = path.relative(DIST, file);
	const html = fs.readFileSync(file, 'utf8');
	const route = routeForFile(file);
	const is404 = relative === '404.html';

	if (!/<html[^>]+lang="en"/.test(html)) fail(`${route}: missing html lang="en"`);
	const title = html.match(/<title>([^<]*)<\/title>/);
	if (!title || !title[1].trim()) fail(`${route}: missing <title>`);
	const description = html.match(/<meta name="description" content="([^"]*)"/);
	if (!description || !description[1].trim()) fail(`${route}: missing meta description`);
	const canonical = html.match(/<link rel="canonical" href="([^"]*)"/);
	if (!is404) {
		if (!canonical) fail(`${route}: missing canonical`);
		else {
			const expected = `${SITE}${route}`;
			if (canonical[1] !== expected) fail(`${route}: canonical ${canonical[1]} != ${expected}`);
		}
	}
	if (!/<meta property="og:title" content="[^"]+"/.test(html)) fail(`${route}: missing og:title`);
	if (!/<meta property="og:image" content="https:\/\/[^"]+"/.test(html)) {
		fail(`${route}: missing absolute og:image`);
	}
	if (!/<meta name="twitter:card" content="summary_large_image"/.test(html)) {
		fail(`${route}: missing twitter card`);
	}

	const jsonLdBlocks = [
		...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)
	];
	if (jsonLdBlocks.length === 0) fail(`${route}: no JSON-LD blocks`);
	const schemaTypes = new Set();
	for (const match of jsonLdBlocks) {
		jsonLdCount += 1;
		try {
			const parsed = JSON.parse(match[1]);
			const items = Array.isArray(parsed) ? parsed : [parsed];
			for (const item of items) {
				const types = Array.isArray(item['@type']) ? item['@type'] : [item['@type']];
				for (const type of types) if (type) schemaTypes.add(type);
			}
		} catch {
			fail(`${route}: invalid JSON-LD`);
		}
	}
	if (!schemaTypes.has('Organization')) fail(`${route}: missing Organization JSON-LD`);
	if (route === '/' && !schemaTypes.has('WebSite')) fail(`/: missing WebSite JSON-LD`);
	if (!HOLD && /^\/foods\/[^/]+\/$/.test(route) && !schemaTypes.has('Recipe')) {
		fail(`${route}: food page missing Recipe JSON-LD`);
	}
	if (!HOLD && route !== '/' && !is404 && !schemaTypes.has('BreadcrumbList')) {
		fail(`${route}: missing BreadcrumbList JSON-LD`);
	}

	for (const match of html.matchAll(/href="(\/[^"]*)"/g)) {
		const href = match[1];
		if (href.startsWith('//')) continue;
		linkedChecks += 1;
		if (!existsForRoute(href)) fail(`${route}: broken internal link ${href}`);
	}
}

let sitemapLocs = [];
const sitemapPath = path.join(DIST, 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
	const sitemap = fs.readFileSync(sitemapPath, 'utf8');
	sitemapLocs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
	if (sitemapLocs.length === 0) fail('sitemap.xml has no URLs');
	for (const loc of sitemapLocs) {
		if (!loc.startsWith(`${SITE}/`)) {
			fail(`sitemap URL uses wrong origin: ${loc}`);
			continue;
		}
		const route = loc.slice(SITE.length);
		if (!existsForRoute(route)) fail(`sitemap URL missing build output: ${loc}`);
	}
	if (sitemapLocs.some((loc) => loc.includes('/search'))) fail('sitemap must not include /search/');
	if (sitemapLocs.some((loc) => loc.includes('/404'))) fail('sitemap must not include 404');
	if (!sitemapLocs.includes(`${SITE}/`)) fail('sitemap missing home URL');
}

const robotsPath = path.join(DIST, 'robots.txt');
if (fs.existsSync(robotsPath)) {
	const robots = fs.readFileSync(robotsPath, 'utf8');
	if (!robots.includes(`Sitemap: ${SITE}/sitemap.xml`)) fail('robots.txt missing Sitemap line');
}

if (HOLD) {
	if (sitemapLocs.length !== 1 || sitemapLocs[0] !== `${SITE}/`) {
		fail('hold sitemap must contain only the home URL');
	}
	for (const forbidden of ['foods', 'districts', 'ingredients', 'festivals', 'pagefind']) {
		if (fs.existsSync(path.join(DIST, forbidden))) {
			fail(`hold build must not contain ${forbidden}/ output`);
		}
	}
	const home = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
	if (!home.includes('odishafood.ig')) fail('hold home is missing the Instagram handle');
	if (!home.includes('dush.in')) fail('hold home is missing the builder website');
	if (home.includes('dushbehera05@gmail.com') || home.toLowerCase().includes('mailto:')) {
		fail('hold home must not include an email address');
	}
	if (!home.includes('og-coming-soon.png')) fail('hold home must use og-coming-soon.png');
	if (home.includes('—') || home.includes('–'))
		fail('hold home must use hyphens instead of long dashes');
	if (htmlFiles.length > 2)
		fail(`hold build should only produce home + 404, found ${htmlFiles.length} HTML files`);
} else {
	const pagefindFiles = fs.existsSync(path.join(DIST, 'pagefind'))
		? fs.readdirSync(path.join(DIST, 'pagefind'))
		: [];
	if (!pagefindFiles.some((name) => name.startsWith('pagefind-entry'))) {
		fail('pagefind index entry file missing');
	}
}

if (errors.length > 0) {
	console.error(`Dist verification failed with ${errors.length} error(s):`);
	for (const error of errors.slice(0, 40)) console.error(`  - ${error}`);
	if (errors.length > 40) console.error(`  ...and ${errors.length - 40} more`);
	process.exit(1);
}

console.log(
	HOLD
		? `Hold dist verified: coming-soon page, 404, sitemap and robots present; no atlas routes generated.`
		: `Dist verified: ${htmlFiles.length} HTML pages, ${jsonLdCount} JSON-LD blocks, ${linkedChecks} internal links, Pagefind index present.`
);
