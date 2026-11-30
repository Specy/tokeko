<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLButtonAttributes, 'aria-label' | 'aria-pressed'> {
		label: string;
		size?: 'sm' | 'md' | 'lg';
		pressed?: boolean;
		emphasis?: boolean;
		quiet?: boolean;
		fill?: boolean;
		el?: HTMLElement;
		children: Snippet;
		onClick?: (e: MouseEvent) => void;
	}

	let {
		label,
		size = 'md',
		pressed,
		emphasis = false,
		quiet = false,
		fill = false,
		class: className,
		el = $bindable(),
		children,
		onClick,
		...rest
	}: Props = $props();
</script>

<button
	bind:this={el}
	type="button"
	{...rest}
	class={['icon-button', size, className]}
	class:quiet
	class:fill
	class:pressed
	class:emphasis
	aria-label={label}
	aria-pressed={pressed}
	onclick={onClick}
>
	{@render children()}
</button>

<style lang="scss">
	@use '../../styles/focus.scss' as *;

	.icon-button {
		display: grid;
		place-items: center;
		flex: none;
		width: var(--icon-button-size);
		height: var(--icon-button-size);
		padding: 0;
		border: none;
		border-radius: var(--r-control);
		background-color: transparent;
		color: inherit;
		cursor: pointer;
		transition:
			background-color var(--dur-fast),
			color var(--dur-fast);
		@include focus-ring($inset: true);

		> :global(svg) {
			width: var(--icon-button-glyph);
			height: var(--icon-button-glyph);
		}

		&:hover:not(:disabled) {
			background-color: var(--hover-bg);
		}

		&:disabled {
			opacity: 0.5;
			cursor: not-allowed;
		}
	}

	.icon-button:where(.sm) {
		--icon-button-size: 1.4rem;
		--icon-button-glyph: var(--fs-caption);
		border-radius: var(--r-chip);
	}
	.icon-button:where(.md) {
		--icon-button-size: 1.8rem;
		--icon-button-glyph: var(--fs-small);
	}
	.icon-button:where(.lg) {
		--icon-button-size: 2.4rem;
		--icon-button-glyph: 1.1rem;
	}

	.icon-button:where(.fill) {
		align-self: stretch;
		width: var(--icon-button-cell, var(--icon-button-size));
		height: auto;
		border-radius: var(--icon-button-radius, 0);
		background-clip: padding-box;
	}

	.quiet:not(:hover, :focus-visible, .pressed, .emphasis) {
		color: var(--text-muted);
	}

	.pressed,
	.pressed:hover:not(:disabled),
	.emphasis,
	.emphasis:hover:not(:disabled) {
		background-color: var(--accent);
		color: var(--accent-text);
	}
	.pressed:focus-visible,
	.emphasis:focus-visible {
		outline-color: var(--accent-text);
	}
</style>
