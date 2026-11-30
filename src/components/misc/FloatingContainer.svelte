<script lang="ts">
	import IconButton from '#cmp/inputs/IconButton.svelte';
	import FaTimes from '~icons/fa/times.svelte';

	export let visible: boolean;
	export let title: string;
	export let style: string = '';

	function onkeydown(event: KeyboardEvent) {
		if (visible && event.key === 'Escape') {
			visible = false;
		}
	}
</script>

<svelte:window {onkeydown} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="floating-backdrop" class:hidden={!visible} onclick={() => (visible = false)}></div>
<div class="floating-place" class:hidden={!visible}>
	<div class="band band-above"></div>
	<div class="band band-left"></div>
	<div class="band band-right"></div>
	<div class="band band-below"></div>
	<div class="floating-container" class:hidden={!visible} {style}>
		<div class="floating-container-header">
			<div class="title">{title}</div>
			<slot name="header" />
			<IconButton
				label="Close {title}"
				title="Close"
				onClick={() => {
					visible = !visible;
				}}
			>
				<FaTimes />
			</IconButton>
		</div>
		<slot />
	</div>
</div>

<style lang="scss">
	@use '../../styles/tray.scss';

	.floating-backdrop {
		position: fixed;
		inset: 0;
		z-index: var(--z-float);
		background-color: var(--scrim);
		opacity: 1;
		transition: opacity var(--dur-base);

		&.hidden {
			opacity: 0;
			pointer-events: none;
			animation: delayHide var(--dur-base) forwards;
		}
	}

	.floating-place {
		position: fixed;
		top: 0;
		left: 0;
		z-index: var(--z-float);
		display: grid;
		grid-template-columns: minmax(1rem, 1fr) auto minmax(1rem, 1fr);
		grid-template-rows: 1fr auto 1fr;
		width: var(--screen-width);
		height: var(--screen-height);
		pointer-events: none;
	}

	.band {
		backdrop-filter: blur(2px);
		opacity: 1;
		transition: opacity var(--dur-base);
	}

	.hidden .band {
		opacity: 0;
		animation: delayHide var(--dur-base) forwards;
	}

	.band-above {
		grid-area: 1 / 1 / 2 / 4;
	}

	.band-left {
		grid-area: 2 / 1;
	}

	.band-right {
		grid-area: 2 / 3;
	}

	.band-below {
		grid-area: 3 / 1 / 4 / 4;
	}

	.floating-container-header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.3rem;
		flex: none;
		min-height: 2.2rem;
		padding: 0 calc((2.2rem - 1px - 1.8rem) / 2) 0 0.8rem;
		border-bottom: 1px solid var(--tray-line);
		background-color: var(--secondary);
		color: var(--secondary-text);
		font-size: var(--fs-small);
		font-weight: 600;
	}

	.title {
		white-space: nowrap;
	}

	.floating-container {
		@include tray.frame;
		grid-area: 2 / 2;
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		min-width: min(30rem, calc(var(--screen-width) - 2rem));
		max-width: calc(var(--screen-width) - 2rem);
		overflow: hidden;
		pointer-events: auto;
		background-color: var(--primary);
		color: var(--primary-text);
		font-family: var(--font-ui);
		opacity: 1;
		transition:
			opacity var(--dur-base),
			transform var(--dur-base),
			scale var(--dur-base);
		transform-origin: top left;
		scale: 1;

		> :global(*) {
			overscroll-behavior: contain;
		}

		&.hidden {
			opacity: 0;
			scale: 1.01;
			transform: translateY(-1rem);
			animation: delayHide var(--dur-base) forwards;
		}
	}

	@keyframes delayHide {
		99% {
		}
		100% {
			visibility: hidden;
		}
	}
</style>
