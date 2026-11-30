<script lang="ts">
	/**
	 * Draggable and keyboard-accessible splitter handle between two panes, ported from asm-editor.
	 * `orientation`: `vertical` sits between side-by-side panes; `horizontal` between stacked ones.
	 * `direction`: `1` if moving toward the end (right/down) grows the pane; `-1` if it shrinks it.
	 */
	interface Props {
		orientation: 'vertical' | 'horizontal';
		size: number;
		min: number;
		max: number;
		direction?: 1 | -1;
		label: string;
		step?: number;
		onResize: (size: number) => void;
		onCommit?: (size: number) => void;
		onReset?: () => void;
		automatic?: boolean;
		collapsed?: boolean;
		collapseBelow?: number;
		onCollapse?: (collapsed: boolean) => void;
		class?: string;
		style?: string;
	}

	let {
		orientation,
		size,
		min,
		max,
		direction = 1,
		label,
		step = 16,
		onResize,
		onCommit,
		onReset,
		automatic = false,
		collapsed = false,
		collapseBelow,
		onCollapse,
		class: className = '',
		style = ''
	}: Props = $props();

	let dragging = $state(false);
	let origin = 0;
	let startSize = 0;
	let startedAutomatic = false;
	const isCollapsed = $derived(!!onCollapse && collapsed);

	function clamp(value: number) {
		return Math.round(Math.min(max, Math.max(min, value)));
	}

	function position(event: PointerEvent) {
		return orientation === 'vertical' ? event.clientX : event.clientY;
	}

	function onpointerdown(event: PointerEvent) {
		if (event.button !== 0) return;
		event.preventDefault();
		dragging = true;
		origin = position(event);
		startSize = isCollapsed ? 0 : size;
		startedAutomatic = !isCollapsed && automatic;
		(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
	}

	function onpointermove(event: PointerEvent) {
		if (!dragging) return;
		const pointed = startSize + (position(event) - origin) * direction;
		if (onCollapse) {
			if (pointed < (collapseBelow ?? min / 2)) {
				if (isCollapsed) return;
				if (startedAutomatic && onReset) onReset();
				else if (startSize && size !== startSize) onResize(startSize);
				onCollapse(true);
				return;
			}
			if (isCollapsed) onCollapse(false);
		}
		const next = clamp(pointed);
		if (next !== size) onResize(next);
	}

	function finish(event: PointerEvent) {
		if (!dragging) return;
		dragging = false;
		(event.currentTarget as HTMLElement).releasePointerCapture?.(event.pointerId);
		onCommit?.(size);
	}

	function onkeydown(event: KeyboardEvent) {
		const [before, after] =
			orientation === 'vertical' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
		if (onCollapse) {
			const grows = event.key === (direction === 1 ? after : before);
			if (event.key === 'Enter' || (isCollapsed && grows)) {
				event.preventDefault();
				event.stopPropagation();
				onCollapse(!isCollapsed);
				return;
			}
			if (isCollapsed) return;
		}
		let next: number | undefined;
		if (event.key === before) next = clamp(size - step * direction);
		else if (event.key === after) next = clamp(size + step * direction);
		else if (event.key === 'Home') next = min;
		else if (event.key === 'End') next = max;
		if (next === undefined) return;
		event.preventDefault();
		event.stopPropagation();
		if (next !== size) onResize(next);
		onCommit?.(next);
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
	class={['splitter', orientation, className]}
	class:dragging
	role="separator"
	aria-orientation={orientation}
	aria-label={label}
	aria-valuenow={isCollapsed ? 0 : Math.round(size)}
	aria-valuemin={onCollapse ? 0 : min}
	aria-valuemax={max}
	tabindex="0"
	{style}
	{onpointerdown}
	{onpointermove}
	onpointerup={finish}
	onpointercancel={finish}
	{onkeydown}
	ondblclick={() => onReset?.()}
></div>

<style lang="scss">
	.splitter {
		position: relative;
		flex: none;
		z-index: 2;
		touch-action: none;
		outline: none;
		border-radius: var(--r-chip);
		background-color: var(--splitter-line, transparent);
		transition: background-color var(--dur-fast);

		&::before {
			content: '';
			position: absolute;
		}

		&::after {
			content: '';
			position: absolute;
			top: 50%;
			left: 50%;
			width: 2px;
			height: 2px;
			border-radius: 50%;
			background-color: currentColor;
			color: var(--background-text);
			opacity: 0.4;
			transform: translate(-50%, -50%);
			pointer-events: none;
			transition: opacity var(--dur-fast);
		}

		&:hover,
		&.dragging,
		&:focus-visible {
			background-color: var(--accent);

			&::after {
				color: var(--accent-text);
				opacity: 1;
			}
		}
	}

	.vertical {
		width: var(--splitter-size, 0.45rem);
		cursor: col-resize;

		&::before {
			inset: 0 -0.2rem;
		}

		&::after {
			box-shadow:
				0 -5px 0 currentColor,
				0 5px 0 currentColor;
		}
	}

	.horizontal {
		height: var(--splitter-size, 0.45rem);
		cursor: row-resize;

		&::before {
			inset: -0.2rem 0;
		}

		&::after {
			box-shadow:
				-5px 0 0 currentColor,
				5px 0 0 currentColor;
		}
	}

	@media (pointer: coarse) {
		.vertical::before {
			inset: 0 -0.5rem;
		}

		.horizontal::before {
			inset: -0.5rem 0;
		}
	}
</style>
