<script lang="ts">
	import geoData from '../data/odisha-districts-geo.json';

	interface DistrictPoint {
		slug: string;
		name: string;
		region: string;
		accent: string;
	}

	interface Props {
		districts: DistrictPoint[];
	}

	let { districts }: Props = $props();

	const geo = geoData as {
		viewBox: string;
		districts: Record<string, { path: string; cx: number; cy: number }>;
	};

	const REGION_LABELS: Record<string, string> = {
		coastal: 'Coastal Odisha',
		northern: 'Northern Odisha',
		southern: 'Southern Odisha',
		kbk: 'KBK Region',
		western: 'Western Odisha'
	};

	const LEGEND = [
		{ key: 'coastal', label: 'Coastal', color: '#b85c38' },
		{ key: 'northern', label: 'Northern', color: '#8a6a2f' },
		{ key: 'southern', label: 'Southern', color: '#4f6d4a' },
		{ key: 'kbk', label: 'KBK', color: '#3f5a78' },
		{ key: 'western', label: 'Western', color: '#9a4a3a' }
	];

	const mapped = $derived(
		districts
			.filter((district) => Boolean(geo.districts[district.slug]))
			.map((district) => ({ ...district, shape: geo.districts[district.slug] }))
	);

	let active = $state<(typeof mapped)[number] | null>(null);

	const activeRegion = $derived(active ? (REGION_LABELS[active.region] ?? active.region) : '');
	const activeShape = $derived(active ? geo.districts[active.slug] : null);

	function clearActive(slug: string) {
		if (active?.slug === slug) active = null;
	}
</script>

<div class="grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-center">
	<div class="relative overflow-hidden rounded-3xl border border-line bg-[#f1e7d4] p-2 sm:p-4">
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox={geo.viewBox}
			class="relative h-auto w-full drop-shadow-[0_12px_20px_rgba(42,33,25,0.14)]"
			role="group"
			aria-label="District map of Odisha"
		>
			<defs>
				<pattern id="map-dots" width="16" height="16" patternUnits="userSpaceOnUse">
					<circle cx="2" cy="2" r="1" fill="#c9b796" opacity="0.55"></circle>
				</pattern>
			</defs>
			<rect width="720" height="600" fill="url(#map-dots)"></rect>
			{#each mapped as district (district.slug)}
				{@const shape = district.shape}
				<a
					href={`/districts/${district.slug}/`}
					aria-label={`${district.name} district`}
					onmouseenter={() => (active = district)}
					onfocus={() => (active = district)}
					onmouseleave={() => clearActive(district.slug)}
					onblur={() => clearActive(district.slug)}
				>
					<title>{district.name} district</title>
					<path
						d={shape.path}
						fill={district.accent || '#b85c38'}
						fill-opacity={active?.slug === district.slug ? 0.9 : 0.34}
						stroke={active?.slug === district.slug ? '#2a2119' : '#fbf8f0'}
						stroke-width={active?.slug === district.slug ? 2.2 : 1.3}
						stroke-linejoin="round"
						class="transition-[fill-opacity,stroke,stroke-width] duration-200"
					></path>
				</a>
			{/each}
			{#if active && activeShape}
				<g pointer-events="none">
					<text
						x={Math.min(Math.max(activeShape.cx, 58), 662)}
						y={Math.min(Math.max(activeShape.cy + 4, 34), 566)}
						text-anchor="middle"
						font-size="13"
						font-weight="700"
						fill="#2a2119"
						stroke="#fbf8f0"
						stroke-width="4"
						stroke-linejoin="round"
						paint-order="stroke"
					>
						{active.name}
					</text>
				</g>
			{/if}
		</svg>
		<p class="relative mt-1 px-2 pb-1 text-center text-[11px] leading-relaxed text-ink-faint">
			Hover, focus or tap a district to preview it — select to open. Boundaries:
			<a
				href="https://datameet.org/maps/"
				target="_blank"
				rel="noopener"
				class="underline decoration-line underline-offset-2 transition-colors hover:text-terracotta"
			>
				DataMeet Maps
			</a>
			(Census 2011), CC BY 2.5 IN, simplified.
		</p>
	</div>

	<div class="flex flex-col gap-5">
		<div class="min-h-32 rounded-3xl border border-line bg-paper-soft p-6" aria-live="polite">
			{#if active}
				<p class="text-xs font-semibold tracking-[0.2em] text-terracotta uppercase">
					{activeRegion}
				</p>
				<p class="mt-2 font-display text-2xl font-semibold text-ink">{active.name}</p>
				<a
					href={`/districts/${active.slug}/`}
					class="mt-3 inline-flex text-sm font-semibold text-terracotta hover:text-terracotta-dark"
				>
					Open district →
				</a>
			{:else}
				<p class="font-display text-2xl font-semibold text-ink">Explore by district</p>
				<p class="mt-2 text-sm leading-relaxed text-ink-soft">
					Odisha's 30 districts, from the coast to the KBK belt. Hover, focus or tap a district on
					the map to preview it, then select it to explore its foods, ingredients and festivals.
				</p>
			{/if}
		</div>
		<ul
			class="grid grid-cols-2 gap-2 text-xs font-medium text-ink-soft sm:grid-cols-3 lg:grid-cols-2"
		>
			{#each LEGEND as region (region.key)}
				<li
					class="flex items-center gap-2 rounded-full border border-line/70 bg-paper-soft px-3 py-1.5"
				>
					<span class="size-2.5 rounded-full" style={`background-color: ${region.color}`}></span>
					{region.label}
				</li>
			{/each}
		</ul>
	</div>
</div>
