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
	export let href: string;
	export let blank = false;
</script>

<a
	class={`btn ${className}`}
	class:hasIcon
	class:icon-left={iconLeft}
	class:active
	class:disabled
	href={disabled ? undefined : href}
	target={disabled || !blank ? undefined : '_blank'}
	rel={disabled || !blank ? undefined : 'noopener noreferrer'}
	role={disabled ? 'link' : undefined}
	aria-disabled={disabled ? 'true' : undefined}
	{title}
	style="
		--btn-color: var(--{color});
		--btn-text: var(--{color}-text);
		--btn-color-hover: var(--{hoverColor ?? `${color}-10`});
		{border ? `--border-color: var(--${border}-10);` : ''}
		{style};
	"
	on:click={(e) => {
		if (disabled) {
			e.preventDefault();
		}
	}}
>
	<slot />
</a>

<style lang="scss">
	@use '../../styles/button.scss';

	.btn {
		@include button.button('.disabled');
	}
</style>
