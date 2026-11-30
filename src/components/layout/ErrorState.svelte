<script lang="ts">
	import type { Snippet } from 'svelte';
	import { copyText } from '#lib/utils';
	import Button from '#cmp/inputs/Button.svelte';
	import FaRedo from '~icons/fa6-solid/rotate-right.svelte';
	import FaCopy from '~icons/fa6-solid/copy.svelte';
	import FaExternalLink from '~icons/fa6-solid/arrow-up-right-from-square.svelte';

	interface Props {
		title: string;
		children?: Snippet;
		error?: unknown;
		reload?: boolean;
		actions?: Snippet;
		compact?: boolean;
		align?: 'center' | 'start';
	}

	let {
		title,
		children,
		error,
		reload = false,
		actions,
		compact = false,
		align = 'center'
	}: Props = $props();

	let copied = $state(false);
	let copyTimeout: ReturnType<typeof setTimeout> | undefined;

	const message = $derived(
		error === undefined
			? undefined
			: error instanceof Error
				? error.message
				: typeof error === 'string'
					? error
					: (JSON.stringify(error) ?? String(error))
	);

	const reportHref = $derived(
		typeof location === 'undefined'
			? 'https://github.com/Specy/tokeko/issues/new'
			: `https://github.com/Specy/tokeko/issues/new?${new URLSearchParams({
					title,
					body: [
						'**Error**',
						'```',
						message ?? '',
						'```',
						`**Page:** ${location.pathname}`,
						`**Browser:** ${navigator.userAgent}`
					].join('\n')
				})}`
	);

	async function copyError() {
		if (message === undefined) return;
		if (await copyText(message, 'Error')) {
			copied = true;
			clearTimeout(copyTimeout);
			copyTimeout = setTimeout(() => (copied = false), 2000);
		}
	}
</script>

<div class="error-state" class:compact class:start={align === 'start'} role="alert">
	<div class="content">
		<div class="title" role="heading" aria-level="2">{title}</div>
		{#if children}
			<div class="description">{@render children()}</div>
		{/if}

		{#if reload || actions}
			<div class="actions">
				{#if reload}
					<Button color="accent" iconLeft on:click={() => location.reload()}>
						<FaRedo />
						Reload the page
					</Button>
				{/if}
				{@render actions?.()}
			</div>
		{/if}

		{#if message !== undefined}
			<section class="error-card" aria-label="Error">
				<div class="error-header">
					<span>Error</span>
					<button type="button" class="copy" onclick={() => void copyError()}>
						<FaCopy />
						{copied ? 'Copied' : 'Copy'}
					</button>
				</div>
				<pre class="error-message">{message}</pre>
			</section>

			<p class="report">
				Still failing{reload ? ' after a reload' : ''}?
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href={reportHref} target="_blank" rel="noopener noreferrer">
					Report it on GitHub
					<FaExternalLink />
				</a>
				with this error.
			</p>
		{/if}
	</div>
</div>

<style lang="scss">
	.error-state {
		display: flex;
		flex: 1;
		width: 100%;
		min-height: 100%;
		overflow: auto;
		padding: 2rem 1rem;
		text-align: start;
		color: var(--background-text);
	}

	.compact {
		padding: 1rem;
		color: var(--secondary-text);
	}

	.content {
		margin: auto;
		display: flex;
		flex-direction: column;
		gap: 1rem;
		width: 100%;
		max-width: 38rem;
	}

	.compact .content {
		gap: 0.7rem;
		max-width: 28rem;
	}

	.start .content {
		margin: 0;
		max-width: 38rem;
	}

	.title {
		min-width: 0;
		margin: 0;
		font-size: 1.6rem;
		font-weight: 600;
		letter-spacing: -0.01em;
	}

	.compact .title {
		font-size: 1.15rem;
	}

	.description {
		margin: 0;
		line-height: 1.5;
		color: var(--text-muted);
		overflow-wrap: anywhere;
	}

	.compact .description {
		font-size: var(--fs-small);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.error-card {
		display: flex;
		flex-direction: column;
		min-width: 0;
		border: 1px solid var(--line);
		border-radius: var(--r-control);
		background: var(--primary);
		overflow: hidden;
	}

	.error-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 2rem;
		padding: 0 0.3rem 0 0.7rem;
		font-size: var(--fs-small);
		font-weight: 600;
		background: color-mix(in srgb, var(--secondary) 72%, var(--tertiary));
		border-bottom: 1px solid var(--line);
	}

	.copy {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.25rem 0.5rem;
		border: none;
		border-radius: var(--r-chip);
		font: inherit;
		font-weight: 400;
		color: inherit;
		background: none;
		cursor: pointer;

		:global(svg) {
			width: var(--fs-small);
		}
		&:hover {
			background: var(--hover-bg);
		}
		&:focus-visible {
			outline: 2px solid var(--accent);
			outline-offset: -2px;
		}
	}

	.error-message {
		margin: 0;
		max-height: 10rem;
		overflow: auto;
		padding: 0.7rem;
		font-family: var(--font-mono);
		font-size: var(--fs-small);
		line-height: 1.5;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		color: var(--primary-text);
		user-select: text;
	}

	.report {
		margin: 0;
		font-size: var(--fs-small);
		color: var(--text-muted);

		a {
			display: inline-flex;
			align-items: center;
			gap: 0.3rem;
			color: var(--accent-15);
			text-decoration: underline;

			:global(svg) {
				width: var(--fs-caption);
			}
		}
	}
</style>
