<script lang="ts">
	interface NavLink {
		href: string;
		label: string;
	}

	let { links, path }: { links: NavLink[]; path: string } = $props();
	let open = $state(false);

	const isActive = (href: string) => path === href || (href !== '/' && path.startsWith(href));

	$effect(() => {
		if (!open) return;
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') open = false;
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});
</script>

<div class="contents">
	<button
		type="button"
		class="ml-auto flex size-10 items-center justify-center rounded-full border border-line bg-paper-soft text-ink transition hover:border-terracotta hover:text-terracotta-dark md:hidden"
		aria-label={open ? 'Close menu' : 'Open menu'}
		aria-expanded={open}
		aria-controls="mobile-menu"
		onclick={() => (open = !open)}
	>
		{#if open}
			<svg
				xmlns="http://www.w3.org/2000/svg"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				class="size-5"
				aria-hidden="true"
			>
				<path d="M6 6 18 18M18 6 6 18"></path>
			</svg>
		{:else}
			<svg
				xmlns="http://www.w3.org/2000/svg"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				class="size-5"
				aria-hidden="true"
			>
				<path d="M4 7h16M4 12h16M4 17h16"></path>
			</svg>
		{/if}
	</button>

	{#if open}
		<button
			type="button"
			tabindex="-1"
			aria-label="Close menu"
			class="absolute inset-x-0 top-full z-30 h-[calc(100vh-4rem)] bg-ink/30 backdrop-blur-[1px] md:hidden"
			onclick={() => (open = false)}
		></button>
		<nav
			id="mobile-menu"
			aria-label="Mobile"
			class="absolute inset-x-0 top-full z-40 rounded-b-3xl border-b border-line bg-paper shadow-[0_28px_50px_-24px_rgba(42,33,25,0.45)] md:hidden"
		>
			<ul class="mx-auto grid max-w-6xl gap-1 px-4 py-4 sm:px-8">
				{#each links as link (link.href)}
					<li>
						<a
							href={link.href}
							aria-current={isActive(link.href) ? 'page' : undefined}
							onclick={() => (open = false)}
							class="flex items-center justify-between rounded-2xl px-4 py-3 font-display text-lg font-semibold transition-colors {isActive(
								link.href
							)
								? 'bg-terracotta/10 text-terracotta-dark'
								: 'text-ink hover:bg-paper-deep'}"
						>
							{link.label}
							<span aria-hidden="true" class="text-terracotta">→</span>
						</a>
					</li>
				{/each}
			</ul>
		</nav>
	{/if}
</div>
