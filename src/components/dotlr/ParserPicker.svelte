<script lang="ts">
	import ChevronDown from '~icons/fa6-solid/chevron-down.svelte';
	import { PARSER_TYPES, type ParserType } from '#src/routes/projects/[projectId]/projectStore';

	const PARSER_LABELS: Record<ParserType, string> = {
		LR0: 'LR(0)',
		SLR1: 'SLR(1)',
		LALR: 'LALR(1)',
		LR1: 'LR(1)'
	};

	export let value: ParserType;
</script>

<div class="picker">
	<select bind:value aria-label="Parsing algorithm" title="Parsing algorithm">
		{#each PARSER_TYPES as type (type)}
			<option value={type}>{PARSER_LABELS[type]}</option>
		{/each}
	</select>
	<ChevronDown aria-hidden="true" />
</div>

<style lang="scss">
	@use '../../styles/radius.scss' as *;

	.picker {
		position: relative;
		display: flex;
		color: var(--background-text);
		border-inline-start: 1px solid var(--tray-line, var(--line));
	}

	select {
		appearance: none;
		padding: 0 1.6rem 0 0.65rem;
		border: 0;
		border-start-end-radius: nested-radius(var(--r-overlay), $border: 1px);
		border-end-end-radius: nested-radius(var(--r-overlay), $border: 1px);
		background-color: var(--background);
		color: inherit;
		font: inherit;
		font-weight: 500;
		cursor: pointer;
		transition: background-color var(--dur-fast);
	}

	select:hover {
		background-color: color-mix(in srgb, var(--background) 85%, var(--primary-text));
	}

	select:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}

	option {
		background: var(--background);
		color: var(--background-text);
	}

	.picker > :global(svg) {
		position: absolute;
		inset-inline-end: 0.55rem;
		top: 50%;
		width: 0.65rem;
		height: 0.65rem;
		transform: translateY(-50%);
		pointer-events: none;
	}
</style>
