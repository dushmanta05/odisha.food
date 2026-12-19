export const paths = {
	home: () => '/',
	foods: () => '/foods/',
	food: (slug: string) => `/foods/${slug}/`,
	districts: () => '/districts/',
	district: (slug: string) => `/districts/${slug}/`,
	ingredients: () => '/ingredients/',
	ingredient: (slug: string) => `/ingredients/${slug}/`,
	festivals: () => '/festivals/',
	festival: (slug: string) => `/festivals/${slug}/`,
	search: () => '/search/',
	about: () => '/about/',
	contact: () => '/contact/',
	categoryAnchor: (category: string) => `/foods/#${category}`
};

export function absoluteUrl(pathOrUrl: string, site: URL | string | undefined): string {
	if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
	const base = site ? new URL(site.toString()) : new URL('https://odisha.food');
	return new URL(pathOrUrl, base).toString();
}
