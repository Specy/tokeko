<script lang="ts">
	import { prompter, PromptType } from '#stores/promptStore';
	import { fade } from 'svelte/transition';
	import { DUR_BASE, motion } from '#src/styles/motion';
	import { tick } from 'svelte';

	interface Props {
		children?: import('svelte').Snippet;
	}

	let { children }: Props = $props();

	let inputEl = $state<HTMLInputElement | undefined>();
	let value = $state('');

	$effect(() => {
		const active = $prompter.promise;
		if (!active) {
			value = '';
			return;
		}
		value = '';
		if ($prompter.type === PromptType.Text) {
			void tick().then(() => inputEl?.focus());
		}
	});

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && $prompter.promise && $prompter.cancellable) {
			event.preventDefault();
			prompter.answer(false);
		}
	}
</script>

<svelte:window {onkeydown} />

{@render children?.()}
{#if $prompter.promise}
	<form
		class="prompt-wrapper"
		out:fade|global={{ duration: motion(DUR_BASE) }}
		onsubmit={(e) => {
			e.preventDefault();
			if ($prompter.type === PromptType.Text) {
				prompter.answer(value);
			} else {
				prompter.answer(true);
			}
		}}
	>
		<div class="prompt-text">
			{$prompter.question}
		</div>
		{#if $prompter.type === PromptType.Text}
			<input
				bind:this={inputEl}
				bind:value
				type="text"
				class="prompt-input"
				aria-label={$prompter.question}
				placeholder={$prompter.placeholder}
				spellcheck={false}
			/>
		{/if}

		<div class="prompt-row">
			{#if $prompter.type === PromptType.Text}
				{#if $prompter.cancellable}
					<button type="button" class="tool" onclick={() => prompter.answer(false)}>Cancel</button>
				{/if}
				<button type="submit" class="tool primary">Ok</button>
			{:else}
				<button type="button" class="tool" onclick={() => prompter.answer(false)}>No</button>
				<button type="button" class="tool primary" onclick={() => prompter.answer(true)}>Yes</button>
			{/if}
		</div>
	</form>
{/if}

<style lang="scss">
	@use '../styles/tray.scss';
	@use '../styles/field.scss';

	.prompt-wrapper {
		@include tray.surface;
		display: flex;
		position: fixed;
		top: 1rem;
		left: 0;
		overflow: hidden;
		max-height: 20rem;
		max-width: min(25rem, calc(100vw - 2rem));
		min-width: min(20rem, calc(100vw - 2rem));
		gap: 0.5rem;
		z-index: var(--z-tray);
		padding: 0.6rem;
		transition: transform var(--dur-base) ease-out;
		flex-direction: column;
		animation: slideIn var(--dur-base) ease-out;
		animation-fill-mode: forwards;
		transform: translateX(calc(50vw - 50%));
	}

	@keyframes slideIn {
		from {
			transform: translateY(-80%) translateX(calc(50vw - 50%)) scale(0.95);
			opacity: 0;
		}
		to {
			transform: translateY(0) translateX(calc(50vw - 50%)) scale(1);
			opacity: 1;
		}
	}

	.prompt-text {
		padding: 0.1rem 0.2rem;
		font-size: var(--fs-small);
		display: flex;
		margin-top: auto;
		line-height: 1.5;
		white-space: pre-wrap;
	}

	.prompt-input {
		@include field.input;
		padding: 0.5rem 0.75rem;
		font-size: var(--fs-small);
	}

	.prompt-row {
		display: flex;
		gap: 0.2rem;
		height: 2.1rem;
		justify-content: flex-end;
	}

	.tool {
		@include tray.tool;
	}

	.primary {
		@include tray.primary;
	}

	@media print {
		.prompt-wrapper {
			display: none;
		}
	}
</style>
