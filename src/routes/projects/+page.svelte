<script lang="ts">
    import ButtonLink from '#cmp/inputs/ButtonLink.svelte';
    import Nav from '#cmp/layout/Nav.svelte';
    import Page from '#cmp/layout/Page.svelte';
    import Row from '#cmp/layout/Row.svelte';
    import ErrorState from '#cmp/layout/ErrorState.svelte';
    import ProjectCard from '#cmp/projects/ProjectCard.svelte';
    import FileDropZone from '#cmp/misc/FileDropZone.svelte';
    import { textDownloader } from '#src/lib/utils';
    import { IMPORTABLE_FILES, importProjectFiles } from '#lib/projectImport';
    import { type Project, type ProjectDetailsPatch, projectStore } from '#stores/userProjectsStore';
    import { prompter } from '#src/stores/promptStore';
    import { toast } from '#src/stores/toastStore';
    import { goto } from '$app/navigation';
    import { resolve } from '$app/paths';
    import { onMount } from 'svelte';
    import { scale } from 'svelte/transition';
    import { motion } from '#src/styles/motion';
    import Button from '#cmp/inputs/Button.svelte';
    import FaPlus from '~icons/fa6-solid/plus.svelte';
    import FaUpload from '~icons/fa6-solid/upload.svelte';

    type LaunchQueueConsumer = (launchParams: {
        files?: { getFile: () => Promise<File> }[];
    }) => void | Promise<void>;

    let fileInput: HTMLInputElement | null = null;

    function openFilePicker() {
        fileInput?.click();
    }

    function onFileInputChange(event: Event) {
        const target = event.currentTarget as HTMLInputElement;
        const files = [...(target.files ?? [])];
        target.value = '';
        if (files.length > 0) {
            void importProjectFiles(files);
        }
    }

    onMount(() => {
        void projectStore.syncProjectsWithStore();

        const launchQueue = (
            window as Window & { launchQueue?: { setConsumer: (cb: LaunchQueueConsumer) => void } }
        ).launchQueue;

        if (launchQueue) {
            launchQueue.setConsumer(async (launchParams) => {
                const handles = launchParams.files ?? [];
                if (handles.length === 0) return;
                const files: File[] = [];
                for (const handle of handles) {
                    try {
                        files.push(await handle.getFile());
                    } catch (error) {
                        console.error(error);
                        toast.error('Failed to read launched project file.');
                    }
                }
                if (files.length === 0) return;
                const imported = await importProjectFiles(files);
                if (imported.length === 1 && handles.length === 1) {
                    await goto(resolve('/projects/[projectId]', { projectId: imported[0].id }));
                }
            });
        }

        return () => {
            launchQueue?.setConsumer(() => {});
        };
    });

    async function deleteProject(project: Project) {
        if (!(await prompter.confirm(`Are you sure you want to delete "${project.name}"?`))) return;
        try {
            await projectStore.deleteProject(project.id);
            toast.logPill(`Project "${project.name}" deleted`);
        } catch (error) {
            console.error(error);
            toast.error(error instanceof Error ? error.message : 'Failed to delete project.');
        }
    }

    async function updateProjectDetails(id: string, details: ProjectDetailsPatch) {
        try {
            await projectStore.updateProjectDetails(id, details);
        } catch (error) {
            console.error(error);
            toast.error("Couldn't save project details.");
        }
    }

    function onDownload(project: Project) {
        textDownloader(JSON.stringify(project), `${project.name}.tokeko`);
    }
</script>

<svelte:head>
    <title>Projects</title>
    <meta name="description" content="Your Tokeko projects" />
</svelte:head>

<Nav />
<Page cropped="50rem" padding="2rem" mobilePadding="1rem" gap="2rem">
    <Row justify="between" wrap gap="0.5rem" align="center">
        <h1>Projects</h1>
        <Row gap="0.5rem" flex1 justify="end" wrap>
            <input
                type="file"
                multiple
                accept=".tokeko,.json,application/json"
                hidden
                bind:this={fileInput}
                on:change={onFileInputChange}
            />
            <Button iconLeft border="secondary" color="background" on:click={openFilePicker}>
                <FaUpload />
                Import
            </Button>
            <ButtonLink href="/projects/new" iconLeft>
                <FaPlus />
                New Project
            </ButtonLink>
        </Row>
    </Row>

    <div class="import-drop">
        <FileDropZone
            title="Drop files here to import them"
            hint={IMPORTABLE_FILES}
            onFiles={(files) => void importProjectFiles(files)}
            onBrowse={openFilePicker}
        />
    </div>

    {#if $projectStore.loadFailed}
        <div class="status-box">
            <ErrorState compact align="start" title="Your projects could not be read" reload>
                The browser did not let this page open its storage. Reload the page, or check that
                the browser allows this site to store data.
            </ErrorState>
        </div>
    {:else if !$projectStore.initialized}
        <h2 role="status">Loading...</h2>
    {:else if !$projectStore.projects.length}
        <p style="width:100%; text-align:center;">No projects yet, create one or import a file!</p>
    {/if}

    <div class="projects-wrapper">
        {#each $projectStore.projects as project, i (project.id)}
            <div
                class="project-cell"
                in:scale|global={{
                    duration: motion(200),
                    delay: motion(i * 50 + 150),
                    start: 0.9
                }}
                out:scale={{ duration: motion(300), start: 0.8 }}
            >
                <ProjectCard
                    {project}
                    on:onDelete={(e) => deleteProject(e.detail.project)}
                    on:onUpdate={(e) => updateProjectDetails(e.detail.id, e.detail.details)}
                    on:onDownload={(e) => onDownload(e.detail.project)}
                />
            </div>
        {/each}
    </div>
</Page>

<style lang="scss">
    .projects-wrapper {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(20rem, 100%), 1fr));
        gap: 1rem;
    }

    .project-cell {
        min-width: 0;
    }

    .status-box {
        border: 1px solid var(--line);
        border-radius: var(--r-control);
        background-color: var(--primary);
    }

    @media (max-width: 650px) {
        .import-drop {
            display: none;
        }

        .projects-wrapper {
            grid-template-columns: minmax(0, 1fr);
        }
    }
</style>
