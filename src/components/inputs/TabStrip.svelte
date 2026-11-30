<script lang="ts" module>
	export interface TabStripTab {
		id: string;
		label: string;
		title?: string;
	}
</script>

<script lang="ts" generics="T extends TabStripTab">
	import { tick, type Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import FaTimes from '~icons/fa/times';
	import IconButton from '#cmp/inputs/IconButton.svelte';

	interface Props {
		tabs: readonly T[];
		selected: string | undefined;
		onselect: (id: string) => void;
		activation?: 'automatic' | 'manual';
		onclose?: (id: string) => void;
		ariaLabel: string;
		look?: 'strip' | 'panel';
		scroll?: boolean;
		tab?: Snippet<[T, boolean]>;
		iconOnly?: boolean;
		tabAttributes?: (tab: T) => HTMLButtonAttributes;
		panelId?: (id: string) => string;
		children?: Snippet;
		style?: string;
	}

	let {
		tabs,
		selected,
		onselect,
		activation = 'automatic',
		onclose,
		ariaLabel,
		look = 'strip',
		scroll = true,
		tab,
		iconOnly = false,
		tabAttributes,
		panelId,
		children,
		style = ''
	}: Props = $props();

	let list: HTMLDivElement | undefined = $state();
	let focusedId: string | undefined = $state(undefined);

	const rovingId = $derived(
		focusedId !== undefined && tabs.some((item) => item.id === focusedId)
			? focusedId
			: tabs.some((item) => item.id === selected)
				? selected
				: tabs[0]?.id
	);

	function tabButtons(): HTMLButtonElement[] {
		if (!list) return [];
		return [...list.querySelectorAll<HTMLButtonElement>(':scope > .tab > [role="tab"]')];
	}

	function moveTo(index: number) {
		const target = tabs[index];
		if (!target) return;
		focusedId = target.id;
		if (activation === 'automatic') onselect(target.id);
		tabButtons()[index]?.focus();
	}

	function keydown(event: KeyboardEvent, index: number) {
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const last = tabs.length - 1;
		let next: number;
		switch (event.key) {
			case 'ArrowRight':
				next = index === last ? 0 : index + 1;
				break;
			case 'ArrowLeft':
				next = index === 0 ? last : index - 1;
				break;
			case 'Home':
				next = 0;
				break;
			case 'End':
				next = last;
				break;
			case 'Delete':
				if (!onclose) return;
				event.preventDefault();
				void close(tabs[index].id);
				return;
			default:
				return;
		}
		event.preventDefault();
		moveTo(next);
	}

	async function close(id: string) {
		const hadFocus = !!list && list.contains(document.activeElement);
		onclose?.(id);
		if (!hadFocus) return;
		await tick();
		if (!list?.isConnected || list.contains(document.activeElement)) return;
		focusedId = undefined;
		const index = tabs.findIndex((item) => item.id === selected);
		tabButtons()[Math.max(index, 0)]?.focus();
	}

	function focusin(event: FocusEvent) {
		const element = (event.target as Element | null)?.closest('.tab');
		const index = element ? [...(list?.children ?? [])].indexOf(element) : -1;
		if (index >= 0 && tabs[index]) focusedId = tabs[index].id;
	}

	function focusout(event: FocusEvent) {
		if (!list?.contains(event.relatedTarget as Node | null)) focusedId = undefined;
	}
</script>

<div
	class="tab-strip {look}"
	class:scroll={scroll && look === 'strip'}
	class:icon-only={iconOnly}
	{style}
>
	<div
		class="tabs"
		role="tablist"
		aria-label={ariaLabel}
		bind:this={list}
		onfocusin={focusin}
		onfocusout={focusout}
	>
		{#each tabs as item, index (item.id)}
			{@const isSelected = item.id === selected}
			<div class="tab" class:selected={isSelected} class:closable={!!onclose} role="none">
				<button
					aria-label={iconOnly ? item.label : undefined}
					title={item.title}
					{...tabAttributes?.(item)}
					type="button"
					class="tab-select"
					role="tab"
					aria-selected={isSelected}
					aria-controls={panelId?.(item.id)}
					tabindex={item.id === rovingId ? 0 : -1}
					onclick={() => onselect(item.id)}
					onkeydown={(event) => keydown(event, index)}
					onauxclick={(event) => {
						if (onclose && event.button === 1) void close(item.id);
					}}
				>
					{#if tab}
						{@render tab(item, isSelected)}
					{:else}
						{item.label}
					{/if}
				</button>
				{#if onclose}
					<IconButton
						size="sm"
						quiet
						fill={look === 'strip'}
						class="tab-close"
						tabindex={item.id === rovingId ? 0 : -1}
						label="Close {item.label}"
						title="Close {item.label}"
						onClick={() => void close(item.id)}
					>
						<FaTimes />
					</IconButton>
				{/if}
			</div>
		{/each}
		{#if look === 'strip'}
			<div class="rest" role="none"></div>
		{/if}
	</div>
	{@render children?.()}
</div>

<style lang="scss">
	@use '../../styles/focus.scss' as *;
	@use '../../styles/radius.scss' as *;

	.tab-strip {
		display: flex;
		align-items: stretch;
		flex: none;
		min-width: 0;
	}

	.tabs {
		display: flex;
		flex: 1 0 auto;
	}

	.tab {
		display: flex;
		align-items: center;
		flex: none;
		min-width: 0;
	}

	.tab-select {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		height: 100%;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font-family: var(--font-ui);
		font-size: var(--fs-small);
		white-space: nowrap;
		cursor: pointer;
		@include focus-ring($inset: true);
	}

	.strip {
		height: var(--tab-strip-height, 2rem);
		background-color: var(
			--tab-strip-bg,
			color-mix(in srgb, var(--background) 65%, var(--primary))
		);
		color: var(--primary-text);

		> :global(*:not(.tabs)),
		.tab,
		.rest {
			border-bottom: 1px solid var(--line);
		}

		.rest {
			flex: 1;
			min-width: 0;
		}

		.tab {
			border-right: 1px solid var(--line);

			&:not(.selected) .tab-select {
				color: var(--text-muted);
			}

			&:not(.selected):hover .tab-select {
				color: inherit;
			}

			&.selected {
				background-color: var(--tab-strip-picked, var(--primary));
				border-bottom-color: var(--tab-strip-picked, var(--primary));
			}
		}

		.tab-select {
			padding: 0 1rem;
		}

		&.icon-only .tab-select {
			padding: 0 0.75rem;
		}

		.closable {
			max-width: 14rem;
			gap: 0.2rem;

			.tab-select {
				padding: 0 0 0 0.9rem;
			}

			:global(.tab-close) {
				--icon-button-cell: 1.9rem;
			}
		}
	}

	.scroll .tabs {
		flex: 1 1 auto;
		min-width: 0;
		overflow-x: auto;

		&::-webkit-scrollbar {
			height: 0.25rem;
			background: transparent;
		}
	}

	$panel-radius: var(--tab-strip-radius, 0.5rem);

	.panel {
		flex-wrap: nowrap;
		overflow: hidden;
		background-color: color-mix(in srgb, var(--background) 85%, var(--secondary));
		border: 1px solid var(--line);
		border-bottom: 0;
		border-radius: $panel-radius $panel-radius 0 0;

		.tabs {
			flex: 1;
			min-width: 0;
		}

		.tab {
			flex: 1;
			align-items: stretch;
		}

		.tab-select {
			flex: 1;
			padding: 0.25rem 0.45rem;
			color: var(--secondary-text);
			transition: background-color var(--dur-fast);
		}

		.tab:not(.selected) .tab-select:hover:not(:active) {
			background-color: var(--hover-bg);
		}

		.selected .tab-select,
		.tab-select:active {
			border-radius: nested-radius($panel-radius, $border: 1px)
				nested-radius($panel-radius, $border: 1px) 0 0;
			transition: background-color 0s;
			background-color: var(--tertiary);
			color: var(--tertiary-text);
		}

		.selected:first-child .tab-select {
			border-top-left-radius: 0;
		}

		.selected:last-child .tab-select {
			border-top-right-radius: 0;
		}
	}
</style>
