import { browser } from '$app/env';

export type ProjectLayout = {
	/** Fraction of the desktop workspace width given to the left editor stack (0..1). */
	leftRatio: number;
	/** Fraction of the left editor stack height given to the grammar panel (0..1). */
	grammarRatio: number;
	/** Fraction of the mobile workspace height given to the editor stack (0..1). */
	mobileEditorRatio: number;
	/** Fraction of the mobile editor stack height given to the grammar panel (0..1). */
	mobileGrammarRatio: number;
	/** Height of the runtime console output panel in pixels when shown. */
	consoleHeight: number;
};

const STORAGE_KEY = 'tokeko_project_layout';

export const PROJECT_LAYOUT_DEFAULTS: ProjectLayout = {
	leftRatio: 0.5,
	grammarRatio: 0.72,
	mobileEditorRatio: 0.6,
	mobileGrammarRatio: 0.66,
	consoleHeight: 220
};

export const PROJECT_LAYOUT_LIMITS = {
	leftRatio: { min: 0.15, max: 0.85 },
	grammarRatio: { min: 0.15, max: 0.85 },
	mobileEditorRatio: { min: 0.25, max: 0.82 },
	mobileGrammarRatio: { min: 0.25, max: 0.82 },
	consoleHeight: { min: 96, max: 900 }
} as const;

function clamp(value: number, limits: { min: number; max: number }) {
	return Math.min(limits.max, Math.max(limits.min, value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finite(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value);
}

export function readStoredProjectLayout(json: string | null): ProjectLayout {
	const layout: ProjectLayout = { ...PROJECT_LAYOUT_DEFAULTS };
	if (!json) return layout;
	let stored: unknown;
	try {
		stored = JSON.parse(json);
	} catch {
		return layout;
	}
	if (!isRecord(stored)) return layout;
	if (finite(stored.leftRatio)) {
		layout.leftRatio = clamp(stored.leftRatio, PROJECT_LAYOUT_LIMITS.leftRatio);
	}
	if (finite(stored.grammarRatio)) {
		layout.grammarRatio = clamp(stored.grammarRatio, PROJECT_LAYOUT_LIMITS.grammarRatio);
	}
	if (finite(stored.mobileEditorRatio)) {
		layout.mobileEditorRatio = clamp(
			stored.mobileEditorRatio,
			PROJECT_LAYOUT_LIMITS.mobileEditorRatio
		);
	}
	if (finite(stored.mobileGrammarRatio)) {
		layout.mobileGrammarRatio = clamp(
			stored.mobileGrammarRatio,
			PROJECT_LAYOUT_LIMITS.mobileGrammarRatio
		);
	}
	if (finite(stored.consoleHeight)) {
		layout.consoleHeight = Math.round(
			clamp(stored.consoleHeight, PROJECT_LAYOUT_LIMITS.consoleHeight)
		);
	}
	return layout;
}

function createProjectLayoutStore() {
	let data = $state<ProjectLayout>({ ...PROJECT_LAYOUT_DEFAULTS });
	let pendingWrite: ReturnType<typeof setTimeout> | undefined;

	function store() {
		if (!browser) return;
		clearTimeout(pendingWrite);
		pendingWrite = setTimeout(() => {
			try {
				localStorage.setItem(STORAGE_KEY, JSON.stringify($state.snapshot(data)));
			} catch (e) {
				console.error(e);
			}
		}, 200);
	}

	if (browser) {
		try {
			data = readStoredProjectLayout(localStorage.getItem(STORAGE_KEY));
		} catch (e) {
			console.error(e);
		}
	}

	return {
		get values(): ProjectLayout {
			return data;
		},
		setLeftRatio(ratio: number) {
			data.leftRatio = clamp(ratio, PROJECT_LAYOUT_LIMITS.leftRatio);
			store();
		},
		resetLeftRatio() {
			data.leftRatio = PROJECT_LAYOUT_DEFAULTS.leftRatio;
			store();
		},
		setGrammarRatio(ratio: number) {
			data.grammarRatio = clamp(ratio, PROJECT_LAYOUT_LIMITS.grammarRatio);
			store();
		},
		resetGrammarRatio() {
			data.grammarRatio = PROJECT_LAYOUT_DEFAULTS.grammarRatio;
			store();
		},
		setMobileEditorRatio(ratio: number) {
			data.mobileEditorRatio = clamp(ratio, PROJECT_LAYOUT_LIMITS.mobileEditorRatio);
			store();
		},
		resetMobileEditorRatio() {
			data.mobileEditorRatio = PROJECT_LAYOUT_DEFAULTS.mobileEditorRatio;
			store();
		},
		setMobileGrammarRatio(ratio: number) {
			data.mobileGrammarRatio = clamp(ratio, PROJECT_LAYOUT_LIMITS.mobileGrammarRatio);
			store();
		},
		resetMobileGrammarRatio() {
			data.mobileGrammarRatio = PROJECT_LAYOUT_DEFAULTS.mobileGrammarRatio;
			store();
		},
		setConsoleHeight(height: number) {
			data.consoleHeight = Math.round(clamp(height, PROJECT_LAYOUT_LIMITS.consoleHeight));
			store();
		},
		resetConsoleHeight() {
			data.consoleHeight = PROJECT_LAYOUT_DEFAULTS.consoleHeight;
			store();
		}
	};
}

export const projectLayout = createProjectLayoutStore();
