<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	interface Props extends HTMLAttributes<HTMLSpanElement> {
		tone?: 'neutral' | 'accent' | 'success' | 'danger' | 'warning';
		color?: string;
		hollow?: boolean;
		label?: string;
	}

	let {
		tone = 'neutral',
		color,
		hollow = false,
		label,
		class: className,
		...rest
	}: Props = $props();
</script>

<span
	{...rest}
	class={['status-dot', tone, className]}
	class:hollow
	style:--dot-color={color}
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
></span>

<style lang="scss">
	.status-dot {
		display: inline-block;
		flex: none;
		box-sizing: border-box;
		width: 0.5rem;
		height: 0.5rem;
		border: 1.5px solid var(--dot-color, var(--dot-tone));
		border-radius: var(--r-pill);
		background-color: var(--dot-color, var(--dot-tone));
	}

	.hollow {
		background-color: transparent;
	}

	.neutral {
		--dot-tone: var(--hint);
	}
	.accent {
		--dot-tone: var(--accent);
	}
	.success {
		--dot-tone: var(--success);
	}
	.danger {
		--dot-tone: var(--danger);
	}
	.warning {
		--dot-tone: var(--warn);
	}
</style>
