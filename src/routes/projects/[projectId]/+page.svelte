<script lang="ts">
    import Button from '#cmp/inputs/Button.svelte';
    import Page from '#cmp/layout/Page.svelte';
    import ErrorState from '#cmp/layout/ErrorState.svelte';
    import { Monaco } from '#src/lib/Monaco';
    import { onMount } from 'svelte';
    import { type Project, projectStore } from '#stores/userProjectsStore';
    import { page } from '$app/state';
    import { resolve } from '$app/paths';
    import Floppy from '~icons/fa/floppy-o';
    import Book from '~icons/fa/book';
    import Share from '~icons/fa/share-alt';
    import Row from '#cmp/layout/Row.svelte';
    import ButtonLink from '#cmp/inputs/ButtonLink.svelte';
    import { toast } from '#src/stores/toastStore';
    import FloatingContainer from '#cmp/misc/FloatingContainer.svelte';
    import Column from '#cmp/layout/Column.svelte';
    import ProjectEditor from '#cmp/projects/ProjectEditor.svelte';
    import lzstring from 'lz-string';
    import { prompter } from '#src/stores/promptStore';
    import FaDonate from '~icons/fa6-solid/hand-holding-dollar.svelte';
    import DotlrDocs from '#cmp/dotlr/DotlrDocs.svelte';
    import Github from '~icons/fa-brands/Github.svelte';
    import { beforeNavigate, goto } from '$app/navigation';
    import { copyText, type Timer } from '#lib/utils';
    import { parseSharedProject, ProjectImportError } from '#lib/projectImport';

    type LoadStatus = 'loading' | 'loaded' | 'error';
    type LoadFailure = {
        title: string;
        description: string;
        error?: unknown;
    };

    const SHARE_BROKEN =
        'The project in the link could not be read: the link was cut short or changed on its way here. Ask for it again.';

    let showDocs = false;
    let status: LoadStatus = 'loading';
    let failure: LoadFailure | null = null;
    let project: Project | undefined;
    let lastSavedSnapshot: Project | null = null;
    let dirty = false;
    let lastSaveFailed = false;
    let changeVersion = 0;
    let autosaveTimer: Timer | undefined;

    function cloneProject(value: Project): Project {
        return {
            ...value,
            keepOpen: { ...value.keepOpen },
            options: { ...value.options }
        };
    }

    function recordEqual<T extends Record<string, unknown>>(a: T, b: T): boolean {
        const keys = Object.keys(a) as (keyof T)[];
        return keys.every((key) => a[key] === b[key]);
    }

    function diffProjectFields(
        saved: Project,
        current: Project
    ): Partial<Omit<Project, 'id'>> {
        const patch: Partial<Omit<Project, 'id'>> = {};
        if (current.name !== saved.name) patch.name = current.name;
        if (current.description !== saved.description) patch.description = current.description;
        if (current.grammar !== saved.grammar) patch.grammar = current.grammar;
        if (current.content !== saved.content) patch.content = current.content;
        if (current.code !== saved.code) patch.code = current.code;
        if (current.parserType !== saved.parserType) patch.parserType = current.parserType;
        if (!recordEqual(current.keepOpen, saved.keepOpen)) {
            patch.keepOpen = { ...current.keepOpen };
        }
        if (!recordEqual(current.options, saved.options)) {
            patch.options = { ...current.options };
        }
        return patch;
    }

    function fail(title: string, description: string, error?: unknown) {
        failure = { title, description, error };
        status = 'error';
    }

    onMount(() => {
        Monaco.load().catch(() => undefined);
        void loadProject();
        return () => {
            clearTimeout(autosaveTimer);
            Monaco.dispose();
        };
    });

    async function loadProject() {
        const id = page.params.projectId;
        status = 'loading';
        failure = null;
        try {
            if (id === 'share') {
                const parsed = parseSharedProject(page.url.searchParams.get('project'));
                lastSavedSnapshot = cloneProject(parsed);
                dirty = false;
                lastSaveFailed = false;
                changeVersion = 0;
                project = parsed;
                status = 'loaded';
                return;
            }
            const loaded = await projectStore.getProject(id);
            if (!loaded) {
                fail(
                    "This project doesn't exist",
                    'It may have been deleted. Projects are kept in the browser they were made in, so one made in another browser or on another device is not here.'
                );
                return;
            }
            lastSavedSnapshot = cloneProject(loaded);
            dirty = false;
            lastSaveFailed = false;
            changeVersion = 0;
            project = loaded;
            status = 'loaded';
        } catch (error) {
            console.error(error);
            if (id === 'share') {
                fail(
                    'This shared link is broken',
                    error instanceof ProjectImportError ? error.message : SHARE_BROKEN
                );
            } else {
                fail(
                    "This project didn't open",
                    "The page could not read it from the browser's storage. Reload the page, or check that the browser allows this site to store data.",
                    error
                );
            }
        }
    }

    function showSaveError(error: unknown) {
        toast.error("Couldn't save project — your latest changes are not stored.", 8000);
        console.error(error);
    }

    async function flushSave(options: { showSavedPill?: boolean } = {}): Promise<boolean> {
        clearTimeout(autosaveTimer);
        autosaveTimer = undefined;
        if (status !== 'loaded' || !project || project.id === 'share' || !lastSavedSnapshot) {
            return false;
        }
        const patch = diffProjectFields(lastSavedSnapshot, project);
        if (Object.keys(patch).length === 0) {
            dirty = false;
            lastSaveFailed = false;
            return true;
        }
        const takenVersion = changeVersion;
        const takenSnapshot = cloneProject(project);
        try {
            await projectStore.updateProject(project.id, patch);
            lastSavedSnapshot = takenSnapshot;
            lastSaveFailed = false;
            if (changeVersion === takenVersion) {
                dirty = false;
            } else if (!autosaveTimer) {
                autosaveTimer = setTimeout(() => {
                    void flushSave();
                }, 1000);
            }
            if (options.showSavedPill) {
                toast.logPill('Project saved');
            }
            return true;
        } catch (error) {
            lastSaveFailed = true;
            dirty = true;
            showSaveError(error);
            return false;
        }
    }

    async function save() {
        if (!project || status !== 'loaded') return;
        if (project.id === 'share') {
            if (
                !(await prompter.confirm(
                    'Do you want to save this shared project in your projects?'
                ))
            ) {
                return;
            }
            try {
                const saved = await projectStore.importProject(cloneProject(project));
                lastSavedSnapshot = cloneProject(saved);
                dirty = false;
                lastSaveFailed = false;
                changeVersion = 0;
                project = saved;
                toast.logPill('Project added to your projects');
                await goto(resolve('/projects/[projectId]', { projectId: saved.id }), {
                    replaceState: true
                });
            } catch (error) {
                lastSaveFailed = true;
                showSaveError(error);
            }
            return;
        }
        await flushSave({ showSavedPill: true });
    }

    async function share() {
        if (!project) return;
        const p = { ...project, id: 'share' };
        const code = lzstring.compressToEncodedURIComponent(JSON.stringify(p));
        const url = `${window.location.origin}/projects/share?project=${code}`;
        await copyText(url, 'Share link');
    }

    function handleProjectUpdate(current: Project | undefined) {
        if (status !== 'loaded' || !current || !lastSavedSnapshot) return;
        const patch = diffProjectFields(lastSavedSnapshot, current);
        if (Object.keys(patch).length > 0) {
            dirty = true;
            changeVersion += 1;
            if (current.id !== 'share') {
                clearTimeout(autosaveTimer);
                autosaveTimer = setTimeout(() => {
                    void flushSave();
                }, 1000);
            }
        } else {
            clearTimeout(autosaveTimer);
            autosaveTimer = undefined;
            dirty = false;
            lastSaveFailed = false;
        }
    }

    $: unsaved =
        status === 'loaded' &&
        project !== undefined &&
        (project.id === 'share' ? dirty : dirty && lastSaveFailed);

    $: handleProjectUpdate(project);

    beforeNavigate((navigation) => {
        if (status !== 'loaded' || !project) return;
        if (unsaved && !navigation.willUnload && navigation.type !== 'goto') {
            if (!confirm('You have unsaved changes. Do you want to leave without saving?')) {
                navigation.cancel();
                return;
            }
        }
        if (project.id !== 'share') {
            void flushSave();
        }
    });

    function onBeforeUnload(event: BeforeUnloadEvent) {
        if (status !== 'loaded' || !project) return;
        if (project.id !== 'share' && dirty && !lastSaveFailed) {
            void flushSave();
        }
        if (!unsaved) return;
        event.preventDefault();
        event.returnValue = 'You have unsaved changes';
    }
</script>

<svelte:window on:beforeunload={onBeforeUnload} />

<svelte:head>
    <title>{project?.name ?? 'Project'} - Tokeko</title>
    <meta name="description" content="Edit your Tokeko project" />
</svelte:head>

<Page style="min-height: var(--screen-height);">
    <Row justify="between" padding="0.5rem" gap="0.5rem" align="center">
        <ButtonLink href="/projects">Projects</ButtonLink>

        <h3 class="clamp-text">
            {project?.name ?? 'Project'}
        </h3>

        <Row gap="0.5rem" style="margin-left: auto; height: 2.4rem">
            <ButtonLink
                href="https://github.com/Specy/tokeko"
                hasIcon
                style="height: 100%; font-size: 1.2rem"
                blank
                title="Github"
            >
                <Github />
            </ButtonLink>
            <ButtonLink
                href="https://specy.app/donate"
                hasIcon
                style="height: 100%; font-size: 1.2rem"
                blank
                title="Donate"
            >
                <FaDonate />
            </ButtonLink>
            {#if status === 'loaded' && project}
                <Button hasIcon on:click={share} title="Share">
                    <Share />
                </Button>
            {/if}
            <Button hasIcon on:click={() => (showDocs = !showDocs)} title="Documentation">
                <Book />
            </Button>
            {#if status === 'loaded' && project && (project.id === 'share' || unsaved)}
                <Button
                    on:click={save}
                    hasIcon
                    color="accent"
                    title={project.id === 'share' ? 'Save to your projects' : 'Retry saving project'}
                >
                    <Floppy />
                </Button>
            {/if}
        </Row>
    </Row>
    {#if status === 'loaded' && project}
        <ProjectEditor bind:project />
    {:else if status === 'error' && failure}
        <ErrorState
            title={failure.title}
            error={failure.error}
            reload={failure.error !== undefined}
        >
            {failure.description}
            {#snippet actions()}
                <ButtonLink href="/projects" color={failure?.error !== undefined ? 'secondary' : 'accent'}>
                    Back to projects
                </ButtonLink>
            {/snippet}
        </ErrorState>
    {:else}
        <div class="col justify-center align-center flex-1" role="status">
            <h1>Loading...</h1>
        </div>
    {/if}
    <FloatingContainer bind:visible={showDocs} title="Documentation">
        <Column
            style="width: 45rem; max-width: calc(100vw - 2rem); max-height: calc(var(--screen-height) * 0.8 - 2.5rem); overflow-y: auto;"
            padding="0.8rem"
            gap="0.5rem"
        >
            <p>
                If you want to read the full documentation, visit
                <a style="text-decoration: underline" target="_blank" href={resolve('/docs/dotlr')}
                    >here</a
                >
            </p>
            <DotlrDocs />
        </Column>
    </FloatingContainer>
</Page>

<style>
    .clamp-text {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    :global(html) {
        overflow-y: scroll;
    }
</style>
