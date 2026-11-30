import { MediaQuery } from 'svelte/reactivity';

export const DUR_FAST = 120;
export const DUR_BASE = 160;
export const EASE_OUT = 'cubic-bezier(0.33, 1, 0.68, 1)';

let reducedMotionQuery: MediaQuery | undefined;

export function prefersLessMotion(): boolean {
	if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
	reducedMotionQuery ??= new MediaQuery('(prefers-reduced-motion: reduce)');
	return reducedMotionQuery.current;
}

export function motion(duration: number): number {
	return prefersLessMotion() ? 0 : duration;
}
