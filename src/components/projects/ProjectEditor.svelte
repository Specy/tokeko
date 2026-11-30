<script lang="ts">
    import Editor from '#cmp/editor/Editor.svelte';
    import Button from '#cmp/inputs/Button.svelte';
    import TabStrip from '#cmp/inputs/TabStrip.svelte';
    import Splitter from '#cmp/layout/Splitter.svelte';
    import {onMount, tick} from 'svelte';
    import {type Project} from '#stores/userProjectsStore';
    import {PROJECT_LAYOUT_LIMITS, projectLayout} from '#stores/projectLayoutStore.svelte';
    import Row from '#cmp/layout/Row.svelte';
    import { createCompilerStore, stringifyGenericError } from '#src/routes/projects/[projectId]/projectStore';
    import Column from "#cmp/layout/Column.svelte";
    import ExpandableContainer from "#cmp/layout/ExpandableContainer.svelte";
    import FirstTableRenderer from "#cmp/dotlr/FirstTableRenderer.svelte";
    import AutomatonTableRenderer from "#cmp/dotlr/AutomatonTableRenderer.svelte";
    import GrammarRenderer from "#cmp/dotlr/GrammarRenderer.svelte";
    import TraceTableRenderer from "#cmp/dotlr/TraceTableRenderer.svelte";
    import ParserPicker from "#cmp/dotlr/ParserPicker.svelte";
    import AutomatonGraphRenderer from "#cmp/dotlr/AutomatonGraphRenderer.svelte";
    import TreeRenderer from "#cmp/dotlr/TreeRenderer.svelte";
    import ParsingTableRenderer from "#cmp/dotlr/ParsingTableRenderer.svelte";
    import GoDown from "~icons/fa6-solid/angles-down.svelte";
    import ParseTreeCodeExecutor from "#cmp/dotlr/ParseTreeCodeExecutor.svelte";
    import type {ConsoleOutput} from "#lib/sandbox";
    import ConsoleEditor from "#cmp/dotlr/ConsoleEditor.svelte";
    import FaCode from "~icons/fa6-solid/code.svelte";
    import FaTextWidth from "~icons/fa6-solid/text-width.svelte";
    import FaPlay from "~icons/fa6-solid/play.svelte";
    import FaSitemap from "~icons/fa6-solid/sitemap.svelte";
    import FaStop from "~icons/fa6-solid/stop.svelte";
    import FaAlignLeft from "~icons/fa6-solid/align-left.svelte";

    const editorConfig = {
        padding: {bottom: 60},
        scrollbar: {verticalScrollbarSize: 6, horizontalScrollbarSize: 6}
    };
    const inputEditorConfig = {
        padding: {bottom: 44},
        scrollbar: {verticalScrollbarSize: 6, horizontalScrollbarSize: 6}
    };
    const resultSections = ['grammar', 'firstAndFollow', 'automaton', 'parsingTable', 'parseTrace'] as const;
    const inputTabs = [
        {id: 'tokens', label: 'Tokens', icon: FaTextWidth},
        {id: 'code', label: 'Code', icon: FaCode}
    ] as const;

    const MIN_COL_WIDTH = 220;
    const MIN_GRAMMAR_HEIGHT = 120;
    const MIN_INPUT_HEIGHT = 136;
    const MIN_TREE_HEIGHT = 140;
    const MIN_MOBILE_GRAMMAR_HEIGHT = 96;
    const MIN_MOBILE_INPUT_HEIGHT = 84;
    const MIN_MOBILE_STACK_HEIGHT = 192;
    const MIN_MOBILE_PIPE_HEIGHT = 120;

    export let project: Project;
    let store = createCompilerStore(project);
    let runtimeResult: ConsoleOutput[] | undefined = undefined;

    let isMobile = false;
    let leftWidth = 0;
    let rightWidth = 0;
    let editorStackHeight = 0;
    let grammarHeight = 0;
    let inputHeight = 0;
    let pipeHeight = 0;

    $: availableWidth = leftWidth + rightWidth;
    $: availableStackHeight = grammarHeight + inputHeight;
    $: availableMobileHeight = editorStackHeight + pipeHeight;

    onMount(() => {
        const media = window.matchMedia('(max-width: 768px)');
        const updateMobile = () => (isMobile = media.matches);
        updateMobile();
        media.addEventListener('change', updateMobile);

        //try to parse but dont show anything if not possible
        parseString();
        if ($store.result?.type === "error") {
            $store.result = undefined;
        }

        return () => {
            media.removeEventListener('change', updateMobile);
        };
    });

    function scrollToResult(id: string) {
        setTimeout(() => {
            const element = document.getElementById(id);
            if (element) {
                element.scrollIntoView({behavior: 'smooth'});
            }
        }, 100);
    }

    function parseString() {
        store?.parseString();
    }

    async function runCode() {
        const res = await store.executeTypescript(project.code);
        runtimeResult = res.consoleOutput;
    }

    async function scrollToNearestResult() {
        await tick();
        const section = resultSections.find(id => project.keepOpen[id] && document.getElementById(id));
        scrollToResult(section ?? 'jump-to');
    }

    function parseGrammar() {
        store?.parseGrammar();
        if ($store.result?.type !== 'error') scrollToNearestResult();
    }

    function reset() {
        runtimeResult = undefined;
        store?.reset();
    }

    $: $store.grammar = project.grammar;
    $: $store.content = project.content;
    $: {
        if (project.parserType !== $store.parserType) {
            $store.parserType = project.parserType;
            reset();
        }
    }
</script>

<div id="result" style="position: absolute; top: 0; right: 0"></div>

<div
    class="wrapper"
    style:--left-ratio={projectLayout.values.leftRatio}
    style:--right-ratio={1 - projectLayout.values.leftRatio}
    style:--mobile-editor-ratio={projectLayout.values.mobileEditorRatio}
    style:--mobile-pipe-ratio={1 - projectLayout.values.mobileEditorRatio}
>
    <div
        class="editor-stack"
        bind:clientWidth={leftWidth}
        bind:clientHeight={editorStackHeight}
        style:--grammar-ratio={projectLayout.values.grammarRatio}
        style:--input-ratio={1 - projectLayout.values.grammarRatio}
        style:--mobile-grammar-ratio={projectLayout.values.mobileGrammarRatio}
        style:--mobile-input-ratio={1 - projectLayout.values.mobileGrammarRatio}
    >
        <div class="editor-panel grammar-panel" bind:clientHeight={grammarHeight}>
            <Editor
                config={editorConfig}
                language="dotlr"
                bind:code={project.grammar}
                highlightedLine={-1}
            />
            <div class="control-tray split-tray" role="group" aria-label="Grammar controls">
                <button
                    type="button"
                    class="tool primary"
                    on:click={parseGrammar}
                    disabled={project.grammar.trim() === ''}
                >
                    <FaAlignLeft/>
                    Parse Grammar
                </button>
                <ParserPicker bind:value={project.parserType}/>
            </div>
        </div>

        <Splitter
            orientation="horizontal"
            size={grammarHeight}
            min={isMobile ? MIN_MOBILE_GRAMMAR_HEIGHT : MIN_GRAMMAR_HEIGHT}
            max={Math.max(
                isMobile ? MIN_MOBILE_GRAMMAR_HEIGHT : MIN_GRAMMAR_HEIGHT,
                availableStackHeight - (isMobile ? MIN_MOBILE_INPUT_HEIGHT : MIN_INPUT_HEIGHT)
            )}
            label="Resize grammar and input panels"
            onResize={(px) => {
                if (availableStackHeight > 0) {
                    const ratio = px / availableStackHeight;
                    if (isMobile) projectLayout.setMobileGrammarRatio(ratio);
                    else projectLayout.setGrammarRatio(ratio);
                }
            }}
            onReset={() => {
                if (isMobile) projectLayout.resetMobileGrammarRatio();
                else projectLayout.resetGrammarRatio();
            }}
        />

        <div class="editor-panel input-panel" bind:clientHeight={inputHeight}>
            <TabStrip
                tabs={inputTabs}
                selected={project.options.mode}
                ariaLabel="Input mode"
                scroll={false}
                panelId={(id) => `input-panel-${id}`}
                onselect={(id) => (project.options.mode = id as 'tokens' | 'code')}
            >
                {#snippet tab(item)}
                    <span class="tab-face">
                        <span class="tab-icon" aria-hidden="true"><item.icon/></span>
                        <span>{item.label}</span>
                    </span>
                {/snippet}
            </TabStrip>
            <div class="input-body">
                <div
                    id="input-panel-code"
                    role="tabpanel"
                    aria-label="Code"
                    class="mode"
                    class:mode-hidden={project.options.mode === 'tokens'}
                >
                    <ParseTreeCodeExecutor
                        config={inputEditorConfig}
                        bind:code={project.code}
                        grammar={$store.grammar}
                    />
                </div>
                <div
                    id="input-panel-tokens"
                    role="tabpanel"
                    aria-label="Tokens"
                    class="mode"
                    class:mode-hidden={project.options.mode === 'code'}
                >
                    <Editor
                        config={inputEditorConfig}
                        runtimeGrammar={project.grammar}
                        parserType={project.parserType}
                        language="dotlr-result"
                        bind:code={project.content}
                        highlightedLine={-1}
                    />
                </div>
                {#if project.options.mode === 'code'}
                    <button type="button" class="tool primary floating-action" on:click={runCode}>
                        <FaPlay/>
                        Run code
                    </button>
                {:else}
                    <button
                        type="button"
                        class="tool primary floating-action"
                        on:click={parseString}
                        disabled={project.grammar.trim() === ''}
                    >
                        <FaSitemap/>
                        Parse String
                    </button>
                {/if}
            </div>
        </div>
    </div>

    <Splitter
        orientation={isMobile ? 'horizontal' : 'vertical'}
        size={isMobile ? editorStackHeight : leftWidth}
        min={isMobile ? MIN_MOBILE_STACK_HEIGHT : MIN_COL_WIDTH}
        max={isMobile
            ? Math.max(MIN_MOBILE_STACK_HEIGHT, availableMobileHeight - MIN_MOBILE_PIPE_HEIGHT)
            : Math.max(MIN_COL_WIDTH, availableWidth - MIN_COL_WIDTH)}
        label="Resize editor and result panels"
        onResize={(px) => {
            if (isMobile) {
                if (availableMobileHeight > 0) {
                    projectLayout.setMobileEditorRatio(px / availableMobileHeight);
                }
            } else if (availableWidth > 0) {
                projectLayout.setLeftRatio(px / availableWidth);
            }
        }}
        onReset={() => {
            if (isMobile) projectLayout.resetMobileEditorRatio();
            else projectLayout.resetLeftRatio();
        }}
    />

    <div
        class="pipe-container"
        bind:clientWidth={rightWidth}
        bind:clientHeight={pipeHeight}
    >
        <div class="pipe-container-inner">
            {#if $store.result?.type === 'error'}
                <pre class="parse-error">{stringifyGenericError($store.result.error)}</pre>
            {:else}
                <TreeRenderer
                    tree={$store.result?.type === 'parse' ? $store.result.result : {
                        type: 'Terminal',
                        value: {
                            slice: 'Root',
                            token: {type: 'Constant', value: 'Root'},
                            span: {offset: 0, length: 0, line: 1, column: 1}
                        }
                    }}
                />
            {/if}
        </div>
        <div class="result-controls" role="group" aria-label="Result controls">
            <button
                type="button"
                class="tool"
                on:click={reset}
                disabled={!$store.result && !runtimeResult}
            >
                <FaStop/>
                Reset
            </button>
            <button
                type="button"
                class="tool icon-tool"
                title="Scroll to nearest result"
                aria-label="Scroll to nearest result"
                on:click={scrollToNearestResult}
                disabled={!$store.result?.parser}
            >
                <GoDown/>
            </button>
        </div>
        {#if runtimeResult}
            <Splitter
                orientation="horizontal"
                direction={-1}
                size={projectLayout.values.consoleHeight}
                min={PROJECT_LAYOUT_LIMITS.consoleHeight.min}
                max={Math.max(
                    PROJECT_LAYOUT_LIMITS.consoleHeight.min,
                    pipeHeight - (isMobile ? 80 : MIN_TREE_HEIGHT)
                )}
                label="Resize console panel"
                onResize={(px) => projectLayout.setConsoleHeight(px)}
                onReset={() => projectLayout.resetConsoleHeight()}
            />
            <div
                class="console-panel"
                style:--console-height="{projectLayout.values.consoleHeight}px"
            >
                <ConsoleEditor logs={runtimeResult}/>
            </div>
        {/if}
    </div>
</div>

{#if $store.result}
    <Column padding="0.5rem" gap="0.5rem">
        <h1 id="jump-to">
            Result
        </h1>
        {#if $store.result?.parser}
            <ExpandableContainer bind:expanded={project.keepOpen.grammar}>
                <Row slot="title" justify="between" align="center" wrap flex1 gap="0.5rem">
                    <h2 id="grammar">Grammar</h2>
                </Row>
                <Row justify="center">
                    <GrammarRenderer grammar={$store.result.grammar}/>
                </Row>
            </ExpandableContainer>
            <ExpandableContainer bind:expanded={project.keepOpen.firstAndFollow}>
                <Row slot="title" justify="between" align="center" wrap flex1 gap="0.5rem">
                    <h2 id="firstAndFollow">First & Follow</h2>
                    <div class="el-header">
                        <Button
                            border="secondary"
                            style="min-width: 9rem"
                            on:click={(e) => {
                                e.stopImmediatePropagation();
                                project.options.columnFirstAndFollow = !project.options.columnFirstAndFollow;
                            }}
                        >
                            {project.options.columnFirstAndFollow ? "View as row" : "View as column"}
                        </Button>
                    </div>
                </Row>
                <Row justify="center">
                    <FirstTableRenderer
                        keys={$store.result.grammar.getSymbols()}
                        column={project.options.columnFirstAndFollow}
                        first={$store.result.parser.getFirstTable()}
                        follow={$store.result.parser.getFollowTable()}
                    />
                </Row>
            </ExpandableContainer>
            <ExpandableContainer bind:expanded={project.keepOpen.automaton}>
                <Row slot="title" justify="between" align="center" wrap flex1 gap="0.5rem">
                    <h2 id="automaton">Automaton</h2>
                    <div class="el-header">
                        <Button
                            border="secondary"
                            style="min-width: 8rem"
                            on:click={(e) => {
                                e.stopImmediatePropagation();
                                project.options.showAutomatonAsGraph = !project.options.showAutomatonAsGraph;
                                if (project.options.showAutomatonAsGraph) {
                                    scrollToResult('automaton');
                                }
                            }}
                        >
                            {project.options.showAutomatonAsGraph ? "Show as table" : "Show as Graph"}
                        </Button>
                        <Button
                            border="secondary"
                            style="min-width: 9rem"
                            on:click={(e) => {
                                e.stopImmediatePropagation();
                                project.options.noAposInAutomaton = !project.options.noAposInAutomaton;
                            }}
                        >
                            {project.options.noAposInAutomaton ? "Show apostrophe" : "Hide apostrophe"}
                        </Button>
                    </div>
                </Row>
                <div style={project.options.showAutomatonAsGraph ? "display: none" : "display: contents"}>
                    <Row justify="center">
                        <AutomatonTableRenderer
                            noApos={project.options.noAposInAutomaton}
                            table={$store.result.parser.getAutomaton()}
                            terminals={$store.result.grammar.getConstantTokens()}
                            nonTerminals={$store.result.grammar.getSymbols()}
                            regexes={[...$store.result.grammar.getRegexTokens().keys()]}
                        />
                    </Row>
                </div>
                <div
                    id="automaton-graph"
                    class="automaton-graph"
                    class:automaton-graph-hidden={!project.options.showAutomatonAsGraph}
                >
                    <AutomatonGraphRenderer
                        automaton={$store.result.parser.getAutomaton()}
                        noApos={project.options.noAposInAutomaton}
                    />
                </div>
            </ExpandableContainer>
            <ExpandableContainer bind:expanded={project.keepOpen.parsingTable}>
                <Row slot="title" justify="between" align="center" wrap flex1 gap="0.5rem">
                    <h2 id="parsingTable">Parsing table</h2>
                    <div class="el-header">
                        <Button
                            border="secondary"
                            style="min-width: 9rem"
                            on:click={(e) => {
                                e.stopImmediatePropagation();
                                project.options.noAposInParsingTable = !project.options.noAposInParsingTable;
                            }}
                        >
                            {project.options.noAposInParsingTable ? "Show apostrophe" : "Hide apostrophe"}
                        </Button>
                    </div>
                </Row>
                <Row justify="center">
                    <ParsingTableRenderer
                        noApos={project.options.noAposInParsingTable}
                        table={$store.result.parser.getParseTables()}
                        terminals={$store.result.grammar.getConstantTokens()}
                        nonTerminals={$store.result.grammar.getSymbols()}
                        regexes={[...$store.result.grammar.getRegexTokens().keys()]}
                    />
                </Row>
            </ExpandableContainer>
        {/if}
        {#if $store.result.type === 'parse'}
            <ExpandableContainer bind:expanded={project.keepOpen.parseTrace}>
                <Row slot="title" justify="between" align="center" wrap flex1 gap="0.5rem">
                    <h2 id="parseTrace">Parse trace</h2>
                    <div class="el-header">
                        <Button
                            border="secondary"
                            style="min-width: 9rem"
                            on:click={(e) => {
                                e.stopImmediatePropagation();
                                project.options.noAposInParseTrace = !project.options.noAposInParseTrace;
                            }}
                        >
                            {project.options.noAposInParseTrace ? "Show apostrophe" : "Hide apostrophe"}
                        </Button>
                    </div>
                </Row>
                <Row justify="center">
                    <TraceTableRenderer
                        grammar={$store.result.grammar}
                        trace={$store.result.trace}
                        noApos={project.options.noAposInParseTrace}
                    />
                </Row>
            </ExpandableContainer>
        {/if}
    </Column>
{/if}

<style lang="scss">
    @use '../../styles/tray.scss';
    @use '../../styles/radius.scss' as *;

    .wrapper {
        display: flex;
        flex-direction: row;
        height: calc(var(--screen-height) - 4rem);
        min-height: 24rem;
        padding: 0 0.5rem;
    }

    .editor-stack {
        display: flex;
        flex-direction: column;
        flex: var(--left-ratio, 0.5) 1 0;
        min-width: 0;
        min-height: 0;
    }

    .editor-panel {
        position: relative;
        isolation: isolate;
        display: flex;
        min-width: 0;
        min-height: 0;
        overflow: hidden;
        border: 1px solid var(--line);
        border-radius: var(--r-control);
        background-color: var(--primary);
    }

    .grammar-panel {
        flex: var(--grammar-ratio, 0.72) 1 0;
    }

    .input-panel {
        flex: var(--input-ratio, 0.28) 1 0;
        flex-direction: column;
    }

    .input-body {
        position: relative;
        display: flex;
        flex: 1;
        min-width: 0;
        min-height: 0;

        :global(.overflow-guard),
        :global(.monaco-editor) {
            border-top-left-radius: 0;
            border-top-right-radius: 0;
        }
    }

    .tab-face {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.55rem;
        font-weight: 600;
        line-height: 1;
    }

    .tab-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        width: 0.9rem;
        height: 0.9rem;

        :global(svg) {
            display: block;
            width: 100%;
            height: 100%;
        }
    }

    .mode {
        display: flex;
        flex: 1;
        min-width: 0;
        min-height: 0;
    }

    .mode-hidden {
        display: none;
    }

    .pipe-container {
        display: flex;
        flex-direction: column;
        flex: var(--right-ratio, 0.5) 1 0;
        min-width: 0;
        min-height: 0;
        overflow: hidden;
    }

    .pipe-container-inner {
        position: relative;
        isolation: isolate;
        display: grid;
        grid-template-rows: minmax(0, 1fr);
        background-color: var(--primary);
        padding: 0.5rem;
        border: 1px solid var(--line);
        border-radius: var(--r-control);
        overflow: hidden;
        min-height: 0;
        flex: 1 1 0;
    }

    .console-panel {
        display: flex;
        flex: none;
        height: var(--console-height, 220px);
        max-height: calc(100% - 9rem);
        min-height: 0;
        overflow: hidden;
    }

    .parse-error {
        margin: 0;
        overflow: auto;
        white-space: pre-wrap;
    }

    .floating-action {
        position: absolute;
        z-index: 5;
        inset-inline-end: 0.5rem;
        inset-block-end: 0.5rem;
        box-shadow: var(--shadow-2);
        font-size: var(--fs-small);
    }

    .result-controls {
        display: flex;
        align-items: stretch;
        align-self: flex-end;
        flex: none;
        gap: 0.4rem;
        margin-top: 0.4rem;
        font-size: var(--fs-small);

        > .tool {
            border: 1px solid var(--line);
            background-color: var(--primary);
            color: var(--primary-text);

            &:hover:not(:disabled) {
                background-color: color-mix(in srgb, var(--primary) 88%, var(--primary-text));
            }
        }
    }

    .control-tray {
        @include tray.surface;
        position: absolute;
        z-index: 5;
        inset-inline-end: 0.5rem;
        inset-block-end: 0.5rem;
        display: flex;
        align-items: stretch;
        gap: 0.2rem;
        padding: 0.2rem;
        font-size: var(--fs-small);
    }

    .split-tray {
        gap: 0;
        padding: 0;
    }

    .split-tray > .tool {
        border-radius: nested-radius(var(--r-overlay), $border: 1px) 0 0
            nested-radius(var(--r-overlay), $border: 1px);
    }

    .tool {
        @include tray.tool-face;
        gap: 0.45rem;
        min-height: 2rem;
        padding: 0 0.7rem;
        border: 0;
        color: inherit;
        font-size: inherit;
    }

    .tool > :global(svg) {
        width: 0.9rem;
        height: 0.9rem;
        flex: none;
    }

    .primary {
        @include tray.primary(null);
    }

    .icon-tool {
        min-width: 2rem;
        padding: 0;
    }

    @media (max-width: 768px) {
        .wrapper {
            flex-direction: column;
            height: calc(100dvh - 4rem);
            min-height: 26rem;
            --splitter-size: 0.65rem;
        }

        .editor-stack {
            flex: var(--mobile-editor-ratio, 0.6) 1 0;
        }

        .grammar-panel {
            flex: var(--mobile-grammar-ratio, 0.66) 1 0;
        }

        .input-panel {
            flex: var(--mobile-input-ratio, 0.34) 1 0;
        }

        .pipe-container {
            flex: var(--mobile-pipe-ratio, 0.4) 1 0;
        }

        .pipe-container-inner {
            flex: 1 1 0;
            min-height: 5rem;
        }

        .console-panel {
            max-height: 45%;
        }

        .result-controls {
            margin-top: 0.3rem;
        }

        .tool {
            min-height: 2.15rem;
        }
    }

    .automaton-graph {
        display: contents;
    }

    .automaton-graph-hidden {
        display: none;
    }

    .el-header {
        display: flex;
        gap: 0.5rem;
        flex: 1;
        justify-content: flex-end;
    }
</style>
