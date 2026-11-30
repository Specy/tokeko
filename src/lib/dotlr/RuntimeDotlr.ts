import type { editor, IDisposable, Position } from 'monaco-editor';
import type { MonacoType } from '#lib/Monaco';
import { Grammar, LR0Parser } from '@specy/dotlr';
import type { Span } from '@specy/dotlr/types';
import { stringifyParsingError } from '#lib/dotlr/dotlrUtils';
import { createParser, type ParserType } from '#src/routes/projects/[projectId]/projectStore';

export function createRuntimeDotlrHoverProvider(monaco: MonacoType) {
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

function createSpanRangeReader(monaco: MonacoType, model: editor.ITextModel, text: string) {
	let byteOffset = 0;
	let utf16Offset = 0;

	// Token spans arrive in input order, so each character only needs to be read once.
	function positionAt(target: number) {
		while (byteOffset < target && utf16Offset < text.length) {
			const codePoint = text.codePointAt(utf16Offset)!;
			byteOffset +=
				codePoint <= 0x7f ? 1 : codePoint <= 0x7ff ? 2 : codePoint <= 0xffff ? 3 : 4;
			utf16Offset += codePoint <= 0xffff ? 1 : 2;
		}
		return model.getPositionAt(utf16Offset);
	}

	return (span: Span) =>
		monaco.Range.fromPositions(positionAt(span.offset), positionAt(span.offset + span.length));
}

let cachedTokenizerGrammar: string | null = null;
let cachedTokenizerParser: LR0Parser | null = null;

function getTokenizerParser(grammar: string): LR0Parser | null {
	if (grammar === cachedTokenizerGrammar) return cachedTokenizerParser;
	cachedTokenizerGrammar = grammar;
	cachedTokenizerParser = null;
	const grammarParser = Grammar.parse(grammar);
	if (!grammarParser.isOk()) return null;
	const parserRes = LR0Parser.fromGrammar(grammarParser.value);
	cachedTokenizerParser = parserRes.isOk()
		? parserRes.value
		: parserRes.error.type === 'Conflict'
			? parserRes.error.value.parser
			: null;
	return cachedTokenizerParser;
}

export function getRuntimeDeltaDecorations(
	monaco: MonacoType,
	model: editor.ITextModel,
	grammar: string,
	text: string
) {
	const parser = getTokenizerParser(grammar);
	if (!parser) return [];
	const tokens = parser.tokenize(text);
	if (!tokens.isOk()) {
		return [];
	}

	const typeAlternate: Record<string, boolean> = {};
	const rangeForSpan = createSpanRangeReader(monaco, model, text);
	return tokens.value.map(({ token }) => {
		typeAlternate[token.object.type] = !(typeAlternate[token.object.type] ?? false);
		return {
			range: rangeForSpan(token.span),
			options: {
				className:
					'runtime-token-' +
					token.object.type +
					(typeAlternate[token.object.type] ? '-alt' : '')
			}
		};
	});
}

export function createDotlrRuntimeRuntimeDiagnostics(
	monaco: MonacoType,
	model: editor.ITextModel,
	_grammar: string,
	parserType: ParserType = 'LALR'
) {
	const disposables: IDisposable[] = [];
	const grammar = Grammar.parse(_grammar);
	const parser = grammar.isOk() ? createParser(parserType, grammar.value) : null;

	function updateDiagnostics() {
		if (model.isDisposed()) return;
		const text = model.getValue();
		const markers: editor.IMarkerData[] = [];
		if (!parser || !parser.isOk()) return monaco.editor.setModelMarkers(model, 'dotlr', []);
		const parsed = parser.value.parse(text);
		if (parsed.isOk()) return monaco.editor.setModelMarkers(model, 'dotlr', []);
		const err = parsed.error;
		const range = createSpanRangeReader(monaco, model, text)(err.value.span);
		markers.push({
			startLineNumber: range.startLineNumber,
			startColumn: range.startColumn,
			endLineNumber: range.endLineNumber,
			endColumn: range.endColumn,
			severity: monaco.MarkerSeverity.Error,
			message: stringifyParsingError(err)
		});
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
