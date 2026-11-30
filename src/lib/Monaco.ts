import { browser } from '$app/env';
import { generateTheme } from '#lib/theme/editorTheme';
import { lazyLoad } from '#lib/lazyLoad';
import type monaco from 'monaco-editor';
import {
	createDotlrCompletion,
	createDotlrFormatter,
	createDotlrHoverProvider,
	createDotlrRuntimeDiagnostics,
	DotlrLanguage
} from '#lib/dotlr/DotlrLanguage';
import { getTsGlobal } from '#lib/dotlr/dotlrTypesString';

export type MonacoType = typeof monaco;

class MonacoLoader {
	private monaco: MonacoType | null = null;
	private toDispose: monaco.IDisposable[] = [];
	private declaredLanguageIds = new Set<string>();
	private languagesRegistered = false;

	constructor() {
		// If preloading fails (e.g. offline), the next load() or editor mount will retry.
		if (browser) this.load().catch(() => undefined);
	}

	dispose = () => {
		for (const disposable of this.toDispose.splice(0).reverse()) {
			disposable.dispose();
		}
		this.languagesRegistered = false;
	};

	async typescriptToJavascript(code: string) {
		const monacoInstance = await this.get();
		const model = monacoInstance.editor.createModel(code, 'typescript');
		try {
			const getWorker = await monacoInstance.typescript.getTypeScriptWorker();
			const worker = await getWorker(model.uri);
			const result = await worker.getEmitOutput(model.uri.toString());
			return result.outputFiles[0].text;
		} finally {
			model.dispose();
		}
	}

	/** Loads and initializes Monaco once; cleared automatically on failure so callers can retry. */
	load(): Promise<MonacoType> {
		return this.loadOnce();
	}

	private readonly loadOnce = lazyLoad(async () => {
		const [monacoInstance] = await Promise.all([
			import('monaco-editor'),
			globalThis.document?.fonts?.load('16px "Fira Code"').catch(() => undefined)
		]);

		self.MonacoEnvironment = {
			getWorker: async function (_, label) {
				if (label === 'typescript' || label === 'javascript') {
					const worker = await import(
						'monaco-editor/languages/features/typescript/ts.worker.js?worker'
					);
					return new worker.default();
				}
				const worker = await import('monaco-editor/editor/editor.worker.js?worker');
				return new worker.default();
			}
		};

		monacoInstance.editor.defineTheme('custom-theme', generateTheme());
		for (const id of ['dotlr', 'dotlr-result']) {
			if (!this.declaredLanguageIds.has(id)) {
				monacoInstance.languages.register({ id });
				this.declaredLanguageIds.add(id);
			}
		}

		monacoInstance.typescript.typescriptDefaults.addExtraLib(getTsGlobal(), 'global.d.ts');
		monacoInstance.typescript.javascriptDefaults.setCompilerOptions({
			strict: true,
			noImplicitAny: true,
			strictNullChecks: true,
			strictFunctionTypes: true
		});

		this.monaco = monacoInstance;
		this.ensureLanguagesRegistered(monacoInstance);
		return monacoInstance;
	});

	private ensureLanguagesRegistered(monacoInstance: MonacoType) {
		if (this.languagesRegistered) return;
		this.languagesRegistered = true;
		this.toDispose.push(
			//@ts-expect-error - Monarch language definition matches runtime schema
			monacoInstance.languages.setMonarchTokensProvider('dotlr', DotlrLanguage),
			monacoInstance.languages.registerDocumentFormattingEditProvider(
				'dotlr',
				createDotlrFormatter()
			),
			monacoInstance.languages.registerHoverProvider(
				'dotlr',
				createDotlrHoverProvider(monacoInstance)
			),
			monacoInstance.languages.registerCompletionItemProvider(
				'dotlr',
				createDotlrCompletion(monacoInstance)
			)
		);
	}

	registerLanguages = () => {
		if (!this.monaco) return;
		this.ensureLanguagesRegistered(this.monaco);
	};

	setRuntimeGrammar(grammar: string) {
		if (!this.monaco) return;
		const libs = this.monaco.typescript.typescriptDefaults.getExtraLibs();
		const ts = getTsGlobal(grammar);
		if (libs['global.d.ts']?.content !== ts) {
			this.monaco.typescript.typescriptDefaults.addExtraLib(ts, 'global.d.ts');
		}
	}

	setTheme = (theme: string) => {
		if (!this.monaco) return;
		this.monaco.editor.setTheme(theme);
	};

	setCustomTheme = (theme: monaco.editor.IStandaloneThemeData) => {
		if (!this.monaco) return;
		this.monaco.editor.defineTheme('custom-theme', theme);
		this.monaco.editor.setTheme('custom-theme');
	};

	registerRuntimePushers = (
		language: 'dotlr' | 'dotlr-result' | 'typescript',
		instance: monaco.editor.ITextModel
	) => {
		if (language === 'dotlr' && this.monaco) {
			const disposer = createDotlrRuntimeDiagnostics(this.monaco, instance);
			return () => disposer.dispose();
		}
		return () => {};
	};

	async get(): Promise<MonacoType> {
		const monacoInstance = this.monaco ?? (await this.load());
		this.ensureLanguagesRegistered(monacoInstance);
		return monacoInstance;
	}
}

export const Monaco = new MonacoLoader();
