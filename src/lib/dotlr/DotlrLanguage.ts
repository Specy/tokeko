import type { editor, IDisposable, languages, Position } from 'monaco-editor';
import type { MonacoType } from '#lib/Monaco';
import { Grammar } from '@specy/dotlr';
import { stringifyGrammarError } from '#lib/dotlr/dotlrUtils';

export const DotlrLanguage = {
	defaultToken: 'invalid',
	ignoreCase: true,
	tokenPostfix: '.dotlr',
	tokenizer: {
		root: [
			[
				/[A-Z][A-Za-z0-9]*/,
				{
					cases: {
						'$S2==start': 'productionHead',
						'@default': 'nonTerminal'
					}
				}
			],
			[/->/, 'productionArrow', '@production'],
			[/'[^']*'/, 'terminal'],
			[/%[a-z][A-Za-z0-9]*/, 'special'],
			[/\/.*?\//, 'regexp'],
			[/\s+/, { cases: { '@eos': { token: 'white', next: '@start' }, '@default': 'white' } }]
		],

		production: [
			[/\n/, 'white', '@start'],
			{ include: '@root' }
		],

		start: [
			[/[A-Z][A-Za-z0-9]*/, 'productionHead', '@root'],
			{ include: '@root' }
		]
	}
};

export function createDotlrFormatter() {
	return {
		provideDocumentFormattingEdits: (model: editor.ITextModel) => {
			const text = model.getValue();
			const grammar = Grammar.parse(text);
			if (grammar.isOk()) {
				return [
					{
						range: model.getFullModelRange(),
						text: grammar.value.stringify().replace('ε', `''`)
					}
				];
			}
			return [
				{
					range: model.getFullModelRange(),
					text
				}
			];
		}
	};
}

export function createDotlrHoverProvider(monaco: MonacoType) {
	return {
		provideHover: (model: editor.ITextModel, position: Position) => {
			const word = model.getWordAtPosition(position);
			const pos = new monaco.Position(position.lineNumber, word?.startColumn ?? position.column);
			const range = new monaco.Range(
				pos.lineNumber,
				pos.column,
				pos.lineNumber,
				pos.column + (word?.word.length ?? 0)
			);

			return {
				range,
				contents: []
			};
		}
	};
}

export function createDotlrRuntimeDiagnostics(monaco: MonacoType, model: editor.ITextModel) {
	const disposables: IDisposable[] = [];

	function updateDiagnostics() {
		if (model.isDisposed()) return;
		const text = model.getValue();
		const grammar = Grammar.parse(text);
		const markers: editor.IMarkerData[] = [];
		if (grammar.isErr()) {
			const e = grammar.error;
			if (e.type === 'UnexpectedToken') {
				markers.push({
					startLineNumber: e.value.line,
					startColumn: e.value.column,
					endLineNumber: e.value.line,
					endColumn: e.value.column + 1,
					severity: monaco.MarkerSeverity.Error,
					message: stringifyGrammarError(e)
				});
			} else if (e.type === 'UnexpectedEof') {
				const position = model.getPositionAt(model.getValueLength());
				markers.push({
					startLineNumber: position.lineNumber,
					startColumn: position.column,
					endLineNumber: position.lineNumber,
					endColumn: position.column,
					severity: monaco.MarkerSeverity.Error,
					message: stringifyGrammarError(e)
				});
			} else if (e.type === 'InvalidRegex') {
				const startPosition = model.getWordAtPosition(
					new monaco.Position(e.value.line, e.value.column)
				);
				markers.push({
					startLineNumber: e.value.line,
					startColumn: startPosition?.startColumn ?? e.value.column,
					endLineNumber: e.value.line,
					endColumn: startPosition?.endColumn ?? e.value.column,
					severity: monaco.MarkerSeverity.Error,
					message: stringifyGrammarError(e)
				});
			}
		}

		monaco.editor.setModelMarkers(model, 'dotlr', markers);
	}

	updateDiagnostics();
	disposables.push(model.onDidChangeContent(updateDiagnostics));

	return {
		dispose() {
			disposables.forEach((d) => d.dispose());
			if (!model.isDisposed()) {
				monaco.editor.setModelMarkers(model, 'dotlr', []);
			}
		}
	};
}

export function createDotlrCompletion(monaco: MonacoType): languages.CompletionItemProvider {
	return {
		triggerCharacters: [' ', '%'],
		provideCompletionItems: (model: editor.ITextModel, position: Position) => {
			const word = model.getWordUntilPosition(position);
			const text = model.getValue();
			const line = model.getLineContent(position.lineNumber);
			const arrowPosition = line.indexOf('->') === -1 ? Infinity : line.indexOf('->') + 2;
			const isRightOfArrow = position.column > arrowPosition;
			if (!isRightOfArrow) return { suggestions: [] };
			const nonTerminals = new Set(
				text
					.split('\n')
					.filter((l) => l.includes('->'))
					.map((l) => l.split('->')[0].trim())
			);
			const suggestions = [...nonTerminals.values()].map((label) => ({
				label,
				kind: monaco.languages.CompletionItemKind.Method,
				insertText: label,
				range: {
					startLineNumber: position.lineNumber,
					startColumn: word.startColumn,
					endLineNumber: position.lineNumber,
					endColumn: word.endColumn
				}
			}));
			return { suggestions };
		}
	};
}
