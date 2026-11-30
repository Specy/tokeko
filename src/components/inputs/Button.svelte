<script lang="ts">
	import type { ColorName } from '#src/stores/themeStore';
	export let disabled = false;
	export let style = '';
	export let hasIcon = false;
	export let iconLeft = false;
	export let color: ColorName = 'secondary';
	export let hoverColor: ColorName | undefined = undefined;
	export let border: ColorName | undefined = undefined;
	export let active = false;
	export let title = '';
	export let className = '';
</script>

<button
	type="button"
	class:hasIcon
	class={`btn ${className}`}
	class:icon-left={iconLeft}
	{title}
	style="
		--btn-color: var(--{color});
		--btn-text: var(--{color}-text);
		--btn-color-hover: var(--{hoverColor ?? `${color}-10`});
		{border ? `--border-color: var(--${border}-10);` : ''}
		{style};
	"
	{disabled}
	on:click
	class:active
>
	<slot />
</button>

<style lang="scss">
	@use '../../styles/button.scss';

	.btn {
		@include button.button(':disabled');
	}
</style>
