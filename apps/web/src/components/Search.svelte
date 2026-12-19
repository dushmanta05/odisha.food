<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		pageMode?: boolean;
		limit?: number;
		placeholder?: string;
	}

	let {
		pageMode = false,
		limit = 8,
		placeholder = 'Search dishes, districts, ingredients…'
	}: Props = $props();

	interface SearchResult {
		url: string;
		title: string;
		excerpt: string;
	}

	interface PagefindResult {
		url: string;
		excerpt: string;
		meta?: { title?: string };
	}

	interface PagefindModule {
		search: (query: string) => Promise<{ results: Array<{ data: () => Promise<PagefindResult> }> }>;
	}

	function decodeEntities(value: string): string {
		return value
			.replace(/&lt;/g, '<')
			.replace(/&gt;/g, '>')
			.replace(/&quot;/g, '"')
			.replace(/&#39;/g, "'")
			.replace(/&amp;/g, '&');
	}

	function excerptParts(excerpt: string): Array<{ text: string; mark: boolean }> {
		return excerpt
			.split(/(<mark>[\s\S]*?<\/mark>)/g)
			.filter(Boolean)
			.map((token) => {
				const mark = token.startsWith('<mark>') && token.endsWith('</mark>');
				const inner = mark ? token.slice(6, -7) : token;
				return { text: decodeEntities(inner.replace(/<[^>]*>/g, '')), mark };
			});
	}

	let query = $state('');
	let results = $state<SearchResult[]>([]);
	let total = $state(0);
	let searched = $state(false);
	let loading = $state(false);
	let unavailable = $state(false);
	let pagefind = $state<PagefindModule | null>(null);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let runId = 0;

	async function ensurePagefind(): Promise<PagefindModule | null> {
		if (pagefind) return pagefind;
		try {
			const path = '/pagefind/pagefind.js';
			const module = (await import(/* @vite-ignore */ path)) as PagefindModule;
			pagefind = module;
			unavailable = false;
			return module;
		} catch {
			unavailable = true;
			return null;
		}
	}

	async function runSearch(raw: string) {
		const current = ++runId;
		const trimmed = raw.trim();
		if (!trimmed) {
			results = [];
			total = 0;
			searched = false;
			loading = false;
			return;
		}
		loading = true;
		const engine = await ensurePagefind();
		if (!engine) {
			loading = false;
			return;
		}
		try {
			const search = await engine.search(trimmed);
			if (current !== runId) return;
			const count = pageMode ? 30 : limit;
			const data = await Promise.all(search.results.slice(0, count).map((item) => item.data()));
			if (current !== runId) return;
			total = search.results.length;
			results = data.map((item) => ({
				url: item.url,
				title: item.meta?.title ?? 'Untitled',
				excerpt: item.excerpt ?? ''
			}));
			searched = true;
		} catch {
			if (current === runId) {
				results = [];
				searched = true;
			}
		} finally {
			if (current === runId) loading = false;
		}
	}

	function onInput(event: Event) {
		query = (event.currentTarget as HTMLInputElement).value;
		if (timer) clearTimeout(timer);
		timer = setTimeout(() => void runSearch(query), 160);
	}

	function onSubmit(event: SubmitEvent) {
		if (!pageMode) return;
		event.preventDefault();
		if (timer) clearTimeout(timer);
		void runSearch(query);
		if (query.trim()) {
			const url = new URL(window.location.href);
			url.searchParams.set('q', query.trim());
			window.history.replaceState(null, '', url);
		}
	}

	onMount(() => {
		if (!pageMode) return;
		const initial = new URLSearchParams(window.location.search).get('q') ?? '';
		if (initial) {
			query = initial;
			void runSearch(initial);
		}
	});
</script>

<div class={pageMode ? 'w-full' : 'relative w-full'}>
	<form
		action="/search/"
		method="get"
		role="search"
		onsubmit={onSubmit}
		class="flex items-center gap-3 rounded-full border border-line bg-paper-soft px-5 shadow-sm transition focus-within:border-terracotta focus-within:shadow-md"
	>
		<label class="flex min-w-0 flex-1 items-center gap-3">
			<span class="sr-only">Search Odisha Food</span>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				stroke-linecap="round"
				class="size-5 shrink-0 text-ink-faint"
				aria-hidden="true"
			>
				<circle cx="11" cy="11" r="7"></circle>
				<path d="m20 20-3.2-3.2"></path>
			</svg>
			<input
				type="search"
				name="q"
				value={query}
				oninput={onInput}
				{placeholder}
				autocomplete="off"
				spellcheck="false"
				class="w-full min-w-0 bg-transparent py-3.5 text-base text-ink placeholder:text-ink-faint focus:outline-none"
			/>
		</label>
		{#if loading}
			<span class="shrink-0 text-xs text-ink-faint" aria-live="polite">Searching…</span>
		{:else}
			<button
				type="submit"
				class="shrink-0 rounded-full bg-terracotta px-4 py-1.5 text-sm font-semibold text-cream transition hover:bg-terracotta-dark"
			>
				Search
			</button>
		{/if}
	</form>

	{#if unavailable && query.trim().length > 0 && !loading && !searched}
		<p class="mt-3 text-sm text-ink-soft">
			Search is available in the production build. Run a build to generate the search index.
		</p>
	{/if}

	{#if searched && !loading && results.length === 0}
		<p class="mt-3 text-sm text-ink-soft">
			No matches for “{query.trim()}”. Try a dish, a district or a local name.
		</p>
	{/if}

	{#if results.length > 0}
		<div
			class={pageMode
				? 'mt-8'
				: 'absolute top-full right-0 left-0 z-30 mt-3 rounded-3xl border border-line bg-paper-soft p-2 shadow-xl'}
		>
			{#if pageMode}
				<p class="mb-3 px-2 text-sm text-ink-soft">
					Showing {results.length} of {total} matches for
					<strong class="text-ink">{query.trim()}</strong>
				</p>
			{/if}
			<ul class={pageMode ? 'space-y-2' : 'space-y-1'}>
				{#each results as result (result.url)}
					<li>
						<a
							href={result.url}
							class="block rounded-2xl px-4 py-3 transition-colors hover:bg-paper-deep/70 focus-visible:bg-paper-deep/70"
						>
							<span class="font-display text-lg leading-snug font-semibold text-ink">
								{result.title}
							</span>
							<p class="search-excerpt mt-1 text-sm leading-relaxed text-ink-soft">
								{#each excerptParts(result.excerpt) as part, index (index)}
									{#if part.mark}<mark>{part.text}</mark>{:else}{part.text}{/if}
								{/each}
							</p>
						</a>
					</li>
				{/each}
			</ul>
			{#if !pageMode && total > results.length}
				<div class="border-t border-line/70 px-4 py-3">
					<a
						href={`/search/?q=${encodeURIComponent(query.trim())}`}
						class="text-sm font-semibold text-terracotta hover:text-terracotta-dark"
					>
						See all {total} matches →
					</a>
				</div>
			{/if}
		</div>
	{/if}
</div>
