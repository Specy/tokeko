<script lang="ts">
	import { toast, ToastType } from '#stores/toastStore';
	import { fly } from 'svelte/transition';
	import { DUR_BASE, motion } from '#src/styles/motion';
	import FaTimes from '~icons/fa/times';
	import IconButton from '#cmp/inputs/IconButton.svelte';
	import StatusDot from '#cmp/misc/StatusDot.svelte';

	interface Props {
		children?: import('svelte').Snippet;
	}

	let { children }: Props = $props();

	const announcement = $derived(
		!$toast.visible
			? ''
			: $toast.type === ToastType.Pill || !$toast.title
				? $toast.message
				: `${$toast.title}: ${$toast.message}`
	);
</script>

{@render children?.()}
<div class="visually-hidden" role="status">
	{#key $toast.id}{announcement}{/key}
</div>
{#key $toast.id}
	{#if $toast.type === ToastType.Toast}
		<div
			class="toast-wrapper"
			class:toastVisible={$toast.visible}
			in:fly|global={{ y: -100, duration: motion(DUR_BASE) }}
		>
			<div class="toast-title">
				{#if $toast.color}<StatusDot color={$toast.color} />{/if}
				<div class="title-text">
					{$toast.title}
				</div>
				<IconButton quiet label="Close" title="Close" onClick={toast.closeToast}>
					<FaTimes />
				</IconButton>
			</div>
			<div class="toast-text">
				{$toast.message}
			</div>
			<div class="toast-progress">
				<div
					class="toast-progress-bar keeps-moving"
					style={`
						animation-duration: ${$toast.duration}ms;
						background-color: ${$toast.color};
					`}
				></div>
			</div>
		</div>
	{:else}
		<div
			class="pill"
			class:pillVisible={$toast.visible}
			in:fly|global={{ y: -100, duration: motion(DUR_BASE) }}
		>
			{$toast.message}
		</div>
	{/if}
{/key}

<style lang="scss">
	@use '../styles/tray.scss';

	.toast-wrapper,
	.pill {
		@include tray.surface;
		position: fixed;
		z-index: var(--z-tray);
		transition: transform var(--dur-base) ease-out;
	}

	.toast-wrapper {
		display: flex;
		flex-direction: column;
		right: 1rem;
		top: 1rem;
		max-height: 10rem;
		width: 20rem;
		overflow: hidden;
		transform: translateY(calc(-100% - 2rem));
	}

	.pill {
		left: 50vw;
		top: 0.5rem;
		text-align: center;
		width: max-content;
		min-width: min(20rem, 100vw - 2rem);
		max-width: calc(100vw - 2rem);
		padding: 0.8rem 1.6rem;
		font-size: var(--fs-body);
		line-height: 1.25;
		font-weight: 500;
		transform: translateY(calc(-100% - 1rem)) translateX(-50%);
	}

	.pillVisible {
		transform: translateY(0) translateX(-50%);
	}

	.toastVisible {
		transform: translateY(0);
	}

	.toast-title {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.35rem 0.35rem 0.35rem 0.75rem;
		border-bottom: 1px solid var(--tray-line);
		font-size: var(--fs-body);
		font-weight: 500;
	}

	.title-text {
		flex: 1;
		min-width: 0;
	}

	.toast-text {
		padding: 0.6rem 0.75rem 0.7rem;
		font-size: var(--fs-small);
		line-height: 1.45;
		display: flex;
		overflow-y: auto;
		white-space: pre-wrap;
	}

	.toast-progress {
		flex: none;
		width: 100%;
		height: 0.15rem;
		overflow: hidden;
	}

	.toast-progress-bar {
		animation-name: mergeToZero;
		animation-timing-function: linear;
		animation-fill-mode: forwards;
		width: 100%;
		height: 100%;
	}

	@keyframes mergeToZero {
		from {
			transform: translateX(0);
		}
		to {
			transform: translateX(-100%);
		}
	}

	@media (max-width: 480px) {
		.toast-wrapper {
			left: 0;
			transform: translateX(calc(50vw - 50%)) translateY(-13rem);
		}
		.toastVisible {
			transform: translateX(calc(50vw - 50%)) translateY(1rem);
		}
	}

	@media print {
		.toast-wrapper,
		.pill {
			display: none;
		}
	}
</style>
