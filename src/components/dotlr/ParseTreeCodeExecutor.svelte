<script lang="ts">
    import Editor from "#cmp/editor/Editor.svelte";
    import type {editor} from 'monaco-editor';

    export let code: string;
    export let grammar: string
    export let config: editor.IStandaloneEditorConstructionOptions = {};
</script>

<Editor
        bind:code
        {config}
        runtimeGrammar={grammar}
        language="typescript"
        highlightedLine={-1}
/>


