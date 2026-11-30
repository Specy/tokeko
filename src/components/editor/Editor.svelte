<script lang="ts">
    import { createEventDispatcher, onDestroy, onMount } from 'svelte';
    import type monaco from 'monaco-editor';
    import { type MonacoType, Monaco } from '#lib/Monaco';
    import { generateTheme } from '#lib/theme/editorTheme';
    import {
        createDotlrRuntimeRuntimeDiagnostics,
        getRuntimeDeltaDecorations
    } from '#lib/dotlr/RuntimeDotlr';
    import type { ParserType } from '#src/routes/projects/[projectId]/projectStore';
    import Button from '#cmp/inputs/Button.svelte';

    export let disabled = false;
    export let code: string;
    export let highlightedLine: number;
    export let hasError = false;
    export let language: 'dotlr' | 'dotlr-result' | 'typescript';
    export let style = '';
    export let editor: monaco.editor.IStandaloneCodeEditor | null = null;
    export let config: monaco.editor.IStandaloneEditorConstructionOptions = {};
    export let runtimeGrammar: string = undefined;
    export let parserType: ParserType = 'LALR';

    let mockEditor: HTMLDivElement | null = null;
    let monacoInstance: MonacoType | null = null;
    let model: monaco.editor.ITextModel | null = null;
    let runtimeDiagnostic: monaco.IDisposable | undefined;
    let loadError = false;
    let destroyed = false;

    const toDispose: (monaco.IDisposable | (() => void))[] = [];
    const dispatcher = createEventDispatcher<{
        change: string;
        breakpointPress: number;
    }>();
    let el: HTMLDivElement;

    function updateRuntimeDiagnostic(
        instance: MonacoType | null,
        activeModel: monaco.editor.ITextModel | null,
        grammar: string,
        type: ParserType
    ) {
        runtimeDiagnostic?.dispose();
        runtimeDiagnostic =
            instance && activeModel && !activeModel.isDisposed() && grammar
                ? createDotlrRuntimeRuntimeDiagnostics(instance, activeModel, grammar, type)
                : undefined;
    }

    $: updateRuntimeDiagnostic(
        monacoInstance,
        language === 'dotlr-result' ? model : null,
        runtimeGrammar,
        parserType
    );

    $: {
        if (editor && runtimeGrammar && language === 'typescript') {
            Monaco.setRuntimeGrammar(runtimeGrammar);
        }
    }

    function wheelWhenScrollable(target: monaco.editor.IStandaloneCodeEditor): () => void {
        const node = target.getDomNode();
        if (!node) return () => {};
        const hold = (event: WheelEvent) => {
            if (target.getContentHeight() > target.getLayoutInfo().height + 1) {
                event.preventDefault();
            }
        };
        node.addEventListener('wheel', hold, { passive: false });
        return () => node.removeEventListener('wheel', hold);
    }

    async function mountEditor() {
        loadError = false;
        let loaded: MonacoType;
        try {
            loaded = await Monaco.get();
        } catch (error) {
            console.error(error);
            if (!destroyed) loadError = true;
            return;
        }
        if (destroyed || !el || !mockEditor) return;

        monacoInstance = loaded;
        Monaco.setCustomTheme(generateTheme());

        const { scrollbar: configScrollbar, ...restConfig } = config;
        const alwaysConsumeMouseWheel = configScrollbar?.alwaysConsumeMouseWheel ?? false;
        const ownedModel = loaded.editor.createModel(code, language.toLowerCase());
        const ownedEditor = loaded.editor.create(el, {
            model: ownedModel,
            theme: 'custom-theme',
            minimap: { enabled: false },
            fontLigatures: true,
            fontFamily: 'Fira Code',
            scrollBeyondLastLine: false,
            glyphMargin: false,
            cursorBlinking: 'phase',
            fontSize: 16,
            smoothScrolling: true,
            cursorSmoothCaretAnimation: 'on',
            readOnly: disabled,
            ...restConfig,
            scrollbar: {
                vertical: 'auto',
                horizontal: 'auto',
                alwaysConsumeMouseWheel,
                ...configScrollbar
            }
        });

        model = ownedModel;
        editor = ownedEditor;

        if (!alwaysConsumeMouseWheel) {
            toDispose.push(wheelWhenScrollable(ownedEditor));
        }

        const observer = new ResizeObserver(() => {
            if (!mockEditor || !editor) return;
            const bounds = mockEditor.getBoundingClientRect();
            editor.layout({
                width: bounds.width,
                height: bounds.height
            });
        });
        observer.observe(mockEditor);
        toDispose.push(() => observer.disconnect());

        const changeDisposer = ownedModel.onDidChangeContent(() => {
            code = ownedModel.getValue();
            dispatcher('change', code);
        });
        toDispose.push(changeDisposer);
        toDispose.push(Monaco.registerRuntimePushers(language, ownedModel));
    }

    onMount(() => {
        void mountEditor();
    });

    $: {
        if (model && !model.isDisposed() && code !== model.getValue()) {
            model.setValue(code);
        }
    }

    onDestroy(() => {
        destroyed = true;
        runtimeDiagnostic?.dispose();
        runtimeDiagnostic = undefined;
        for (const d of toDispose.splice(0).reverse()) {
            if (typeof d === 'function') d();
            else d.dispose();
        }
        editor?.dispose();
        editor = null;
        if (model && !model.isDisposed()) {
            model.dispose();
        }
        model = null;
    });

    $: decorations = editor?.createDecorationsCollection();
    $: {
        if (editor && monacoInstance && model && !model.isDisposed() && decorations) {
            decorations.set([
                ...(highlightedLine >= 0
                    ? [
                          {
                              range: new monacoInstance.Range(
                                  highlightedLine + 1,
                                  0,
                                  highlightedLine + 1,
                                  0
                              ),
                              options: {
                                  className: hasError ? 'error-line' : 'selected-line',
                                  inlineClassName: 'selected-line-text',
                                  isWholeLine: true
                              }
                          }
                      ]
                    : []),
                ...(runtimeGrammar && language === 'dotlr-result'
                    ? getRuntimeDeltaDecorations(monacoInstance, model, runtimeGrammar, code)
                    : [])
            ]);
        }
    }

    $: {
        if (editor && highlightedLine > 0) {
            editor.revealLineInCenter(highlightedLine);
        }
    }
    $: editor?.updateOptions({ readOnly: disabled });
</script>

<div bind:this={mockEditor} class="mock-editor" {style}>
    {#if loadError}
        <div class="loading error" role="alert">
            <span>Could not load the code editor.</span>
            <Button color="accent" on:click={() => void mountEditor()}>Retry</Button>
        </div>
    {:else if !editor}
        <div class="loading" role="status">Loading editor...</div>
    {/if}
    <div bind:this={el} class="editor"></div>
</div>

<style lang="scss">
    :global(.selected-line) {
        background-color: var(--accent);
        color: var(--accent-text);
    }

    :global(.runtime-token-Constant, .runtime-token-Constant-alt) {
        background: rgba(100, 74, 72, 0.2);
        border-radius: 2px;
        border: solid 1px rgba(100, 74, 72, 1);
    }

    :global(.runtime-token-Regex, .runtime-token-Regex-alt) {
        background: rgb(78, 143, 121, 0.1);
        border-radius: 2px;
        border: solid 1px rgb(78, 143, 121, 0.8);
    }

    :global(.overflow-guard, .monaco-editor) {
        border-radius: 0.4rem;
    }

    :global(.error-line) {
        background-color: var(--red);
        color: var(--red-text);
    }

    :global(.selected-line-text) {
        color: var(--accent-text) !important;
    }

    :global(.find-widget) {
        border-radius: 0.3rem !important;
        top: 1rem !important;
        right: 1rem !important;
    }

    :global(.editor-widget.suggest-widget) {
        border-radius: 0.3rem !important;
        overflow: hidden;
    }

    :global(.monaco-editor-overlaymessage .message) {
        border-radius: 0.3rem !important;
        border-bottom-left-radius: 0 !important;
    }

    :global(.monaco-inputbox) {
        border-radius: 0.2rem;
    }

    :global(.monaco-hover) {
        border-radius: 0.3rem;
        box-shadow: 0 3px 10px rgb(0 0 0 / 0.2);
        border: 1px solid var(--accent2) !important;
    }

    :global(.monaco-editor .monaco-hover .hover-row:not(:first-child):not(:empty)) {
        border-top: 1px solid var(--accent2) !important;
    }

    :global(.find-widget) {
        transform: translateY(calc(-100% - 1.2rem)) !important;
    }

    :global(.find-widget.visible) {
        transform: translateY(0) !important;
    }

    .mock-editor {
        display: flex;
        position: relative;
        flex: 1;
    }

    :global(.breakpoint-glyph),
    :global(.hovered-glyph) {
        width: calc(22px - 0.6rem) !important;
        height: calc(22px - 0.6rem) !important;
        margin-top: 0.3rem;
        cursor: pointer;
        margin-left: 0.6rem;
        background-color: var(--accent);
        border-radius: 1rem;
    }

    :global(.hovered-glyph) {
        background-color: var(--accent2) !important;
    }

    .editor {
        display: flex;
        position: absolute;
        flex: 1;
        box-shadow: 0 3px 10px rgb(0 0 0 / 0.2);
    }

    .loading {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        width: 100%;
        height: 100%;
        justify-content: center;
        align-items: center;
        background-color: var(--secondary);
        color: var(--secondary-text);
        border-radius: 0.4rem;
        font-size: 1.1rem;
        font-weight: 500;
        animation: infinite 3s pulse ease-in-out;
        position: absolute;
        z-index: 1;
    }

    .loading.error {
        animation: none;
        background-color: var(--primary);
        color: var(--primary-text);
    }

    @keyframes pulse {
        0% {
            background-color: var(--secondary);
        }
        50% {
            background-color: var(--primary);
        }
        100% {
            background-color: var(--secondary);
        }
    }
</style>
