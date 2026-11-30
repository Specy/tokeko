<script lang="ts">
    import {resolve} from '$app/paths';
    import DocsSeo from "#cmp/seo/DocsSeo.svelte";
    import {createProject} from "#stores/userProjectsStore";
    import lzstring from "lz-string";
    import DotlrDocs from "#cmp/dotlr/DotlrDocs.svelte";
    import Page from "#cmp/layout/Page.svelte";

    const p = createProject();
    const s = lzstring.compressToEncodedURIComponent(JSON.stringify(p));
    const url = resolve(`/projects/[projectId]?project=${s}`, {projectId: 'share'});
</script>

<DocsSeo
	title="Introduction to LR parsing"
	description="How Tokeko builds LR(0), SLR(1), LALR(1), and LR(1) parsers: grammar syntax, FIRST and FOLLOW sets, the automaton, ACTION and GOTO tables, and the parse trace."
	path="/docs/dotlr"
/>

<Page cropped="70ch" padding='1rem' mobilePadding='1rem' gap="1rem" style="padding-top: 2rem">
    <h1>
        Tokeko documentation
    </h1>
    <DotlrDocs/>
    <a href="{url}" class="tryit">
        Try it
    </a>
</Page>


<style>
    .tryit {
        border-radius: 0.8rem;
        width: 100%;
        background-color: var(--accent);
        color: var(--accent-text);
        padding: 0.5rem 1rem;
        text-align: center;
    }
</style>
