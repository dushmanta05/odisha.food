export const REGIONS = ['coastal', 'northern', 'southern', 'kbk', 'western'] as const;
export type Region = (typeof REGIONS)[number];

export const CATEGORIES = [
	'sweet',
	'snack',
	'main',
	'rice',
	'dal',
	'drink',
	'pickle',
	'festive',
	'tribal'
] as const;
export type FoodCategory = (typeof CATEGORIES)[number];

export const INGREDIENT_TYPES = [
	'grain',
	'vegetable',
	'fruit',
	'spice',
	'dairy',
	'seafood',
	'other'
] as const;
export type IngredientType = (typeof INGREDIENT_TYPES)[number];

export const REGION_LABELS: Record<Region, string> = {
	coastal: 'Coastal Odisha',
	northern: 'Northern Odisha',
	southern: 'Southern Odisha',
	kbk: 'KBK Region',
	western: 'Western Odisha'
};

export const REGION_BLURBS: Record<Region, string> = {
	coastal: 'Rice, fish, coconut and temple sweets along the Bay of Bengal.',
	northern: 'Sal forests, pithas and tribal kitchens of the north.',
	southern: 'Hill millets, coastal markets and temple towns of the south.',
	kbk: 'The Kalahandi–Balangir–Koraput belt: millets, forest produce and hearty stews.',
	western: 'The rice bowl of western Odisha, home of Nuakhai and slow-cooked curries.'
};

export const CATEGORY_LABELS: Record<FoodCategory, string> = {
	sweet: 'Sweets',
	snack: 'Snacks & Street Food',
	main: 'Main Dishes',
	rice: 'Rice & Pakhala',
	dal: 'Dal & Lentils',
	drink: 'Drinks',
	pickle: 'Pickles & Preserves',
	festive: 'Festive Pithas',
	tribal: 'Tribal & Forest Foods'
};

export const CATEGORY_BLURBS: Record<FoodCategory, string> = {
	sweet: 'Chhena sweets, syrupy fried treats and temple prasad.',
	snack: 'Evening plates, chaat-style bowls and fried bites.',
	main: 'Everyday curries, mustard gravies and festive mains.',
	rice: 'The heart of every Odia meal, from pakhala to sweet pulao.',
	dal: 'Lentils simmered with vegetables and gentle tempering.',
	drink: 'Cooling drinks and traditional beverages.',
	pickle: 'Oil, salt and sun: Odisha’s pantry in jars.',
	festive: 'Pithas and sweets tied to festivals and seasons.',
	tribal: 'Forest ingredients and millet traditions of Odisha’s interiors.'
};

export const INGREDIENT_TYPE_LABELS: Record<IngredientType, string> = {
	grain: 'Grains & Millets',
	vegetable: 'Vegetables',
	fruit: 'Fruits',
	spice: 'Spices',
	dairy: 'Dairy',
	seafood: 'Seafood',
	other: 'Other'
};

export const CATEGORY_ORDER: readonly FoodCategory[] = CATEGORIES;
export const INGREDIENT_TYPE_ORDER: readonly IngredientType[] = INGREDIENT_TYPES;
export const REGION_ORDER: readonly Region[] = REGIONS;
