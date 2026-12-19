<script lang="ts">
	interface DistrictPoint {
		slug: string;
		name: string;
		region: string;
		accent: string;
		lat: number | null;
		lng: number | null;
	}

	interface Props {
		districts: DistrictPoint[];
	}

	let { districts }: Props = $props();

	interface Plotted extends DistrictPoint {
		lat: number;
		lng: number;
		x: number;
		y: number;
	}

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

	const WIDTH = 560;
	const HEIGHT = 560;
	const PAD = 44;
	const LNG_MIN = 81.3;
	const LNG_MAX = 87.65;
	const LAT_MIN = 17.55;
	const LAT_MAX = 22.6;

	function project(lat: number, lng: number) {
		return {
			x: PAD + ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * (WIDTH - 2 * PAD),
			y: PAD + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (HEIGHT - 2 * PAD)
		};
	}

	const outlineCoords: Array<[number, number]> = [
		[83.2, 21.9],
		[83.7, 22.22],
		[84.45, 22.25],
		[85.2, 22.05],
		[85.75, 21.95],
		[86.35, 22.38],
		[86.95, 22.05],
		[87.08, 21.55],
		[86.7, 21.1],
		[86.92, 20.75],
		[86.55, 20.45],
		[86.95, 20.25],
		[86.55, 19.95],
		[86.2, 19.92],
		[85.85, 19.62],
		[85.55, 19.52],
		[85.1, 19.22],
		[84.9, 18.92],
		[84.45, 18.88],
		[84.1, 18.5],
		[83.55, 18.3],
		[83.05, 18.12],
		[82.55, 17.78],
		[82.05, 17.7],
		[81.68, 18.0],
		[81.55, 18.45],
		[81.82, 18.85],
		[81.8, 19.35],
		[82.05, 19.8],
		[82.28, 20.25],
		[82.4, 20.7],
		[82.58, 21.1],
		[82.9, 21.45],
		[83.05, 21.8]
	];

	const outline = outlineCoords
		.map(([lng, lat]) => {
			const point = project(lat, lng);
			return `${point.x.toFixed(1)},${point.y.toFixed(1)}`;
		})
		.join(' ');

	const points: Plotted[] = $derived.by(() =>
		districts
			.filter(
				(district): district is DistrictPoint & { lat: number; lng: number } =>
					typeof district.lat === 'number' && typeof district.lng === 'number'
			)
			.map((district) => {
				const position = project(district.lat, district.lng);
				return { ...district, ...position };
			})
			.sort((a, b) => a.x - b.x)
	);

	let active = $state<Plotted | null>(null);
	const activeRegion = $derived(active ? (REGION_LABELS[active.region] ?? active.region) : '');

	function clearActive(slug: string) {
		if (active?.slug === slug) active = null;
	}
</script>

<div class="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-center">
	<div class="rounded-3xl border border-line bg-paper-soft p-4 sm:p-6">
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
			class="h-auto w-full"
			role="group"
			aria-label="Stylised map of Odisha districts"
		>
			<defs>
				<pattern id="map-dots" width="14" height="14" patternUnits="userSpaceOnUse">
					<circle cx="2" cy="2" r="1" fill="#d8c8ab" opacity="0.55"></circle>
				</pattern>
			</defs>
			<polygon
				points={outline}
				fill="#efe4cf"
				stroke="#c9b796"
				stroke-width="2"
				stroke-linejoin="round"
			></polygon>
			<polygon points={outline} fill="url(#map-dots)" pointer-events="none"></polygon>
			{#each points as district (district.slug)}
				<a
					href={`/districts/${district.slug}/`}
					aria-label={`${district.name} district`}
					onmouseenter={() => (active = district)}
					onfocus={() => (active = district)}
					onmouseleave={() => clearActive(district.slug)}
					onblur={() => clearActive(district.slug)}
				>
					<title>{district.name} district</title>
					<circle cx={district.x} cy={district.y} r="15" fill="transparent"></circle>
					<circle
						cx={district.x}
						cy={district.y}
						r={active?.slug === district.slug ? 9 : 7}
						fill={district.accent}
						stroke="#fbf8f0"
						stroke-width="2.5"
					></circle>
				</a>
			{/each}
			{#if active}
				<g pointer-events="none">
					<text
						x={active.x + (active.x > WIDTH - 150 ? -14 : 14)}
						y={active.y + 4}
						text-anchor={active.x > WIDTH - 150 ? 'end' : 'start'}
						font-size="13"
						font-weight="700"
						fill="#2a2119"
						stroke="#fbf8f0"
						stroke-width="3"
						paint-order="stroke"
					>
						{active.name}
					</text>
				</g>
			{/if}
		</svg>
		<p class="mt-2 text-center text-xs text-ink-faint">
			Stylised district map — hover or focus a marker, select it to open the district.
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
					Hover or focus a marker to preview a district, then select it to explore its foods,
					ingredients and festivals.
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
