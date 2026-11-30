<script lang="ts">
	import ButtonLink from '#cmp/inputs/ButtonLink.svelte';
	import Card from '#cmp/layout/Card.svelte';
	import Column from '#cmp/layout/Column.svelte';
	import Row from '#cmp/layout/Row.svelte';
	import type { Project, ProjectDetailsPatch } from '#stores/userProjectsStore';
	import { createEventDispatcher } from 'svelte';
	import sago from 's-ago';
	import Delete from '~icons/fa/Trash.svelte';
	import Download from '~icons/fa6-solid/download.svelte';
	import Button from '#cmp/inputs/Button.svelte';
	import SyntaxHighlighter from '#cmp/SyntaxHighlighter.svelte';

	export let project: Project;

	const dispatcher = createEventDispatcher<{
		onUpdate: { id: string; details: ProjectDetailsPatch };
		onDownload: { project: Project };
		onDelete: { project: Project };
	}>();

	let name = project.name;
	let description = project.description;
	let syncedName = project.name;
	let syncedDescription = project.description;

	function syncFromProject(next: Project) {
		if (next.name !== syncedName) {
			name = next.name;
			syncedName = next.name;
		}
		if (next.description !== syncedDescription) {
			description = next.description;
			syncedDescription = next.description;
		}
	}

	$: syncFromProject(project);

	function save() {
		const details: ProjectDetailsPatch = {};
		if (name !== project.name) details.name = name;
		if (description !== project.description) details.description = description;
		if (details.name === undefined && details.description === undefined) return;
		dispatcher('onUpdate', { id: project.id, details });
	}
</script>

<Card
	border="secondary"
	style="position:relative; min-height: 12rem; max-height: 20rem; min-width: 0; overflow: hidden;"
	radius="0.4rem"
>
	<div class="blurred-underlay" aria-hidden="true">
		<SyntaxHighlighter source={project.grammar} language="dotlr" style="font-size: 1rem" />
	</div>
	<Column style="z-index: 2; flex: 1; min-width: 0;">
		<Column padding="0.5rem; margin-bottom: 0.4rem;" style="flex:1; min-width: 0;">
			<div
				class="title"
				contenteditable
				bind:textContent={name}
				spellcheck="false"
				role="textbox"
				aria-label="Project name"
				tabindex="0"
				on:blur={save}
			></div>
			<div
				class="description"
				contenteditable
				bind:textContent={description}
				spellcheck="false"
				role="textbox"
				aria-label="Project description"
				aria-multiline="true"
				tabindex="0"
				on:blur={save}
			></div>
			<div class="project-dates">
				<span>Last update </span> <span>{sago(new Date(project.updatedAt))}</span>
				<span>Created </span> <span>{sago(new Date(project.createdAt))}</span>
			</div>
		</Column>
		<Row
			background="secondary"
			style="border-radius:0 0 0.4rem 0.4rem;"
			padding="0.3rem"
			justify="end"
			gap="0.5rem"
		>
			<Button
				on:click={() => dispatcher('onDownload', { project })}
				hasIcon
				title="Download project"
			>
				<Download />
			</Button>
			<Button
				on:click={() => dispatcher('onDelete', { project })}
				hoverColor="danger"
				hasIcon
				title="Delete project"
			>
				<Delete />
			</Button>
			<ButtonLink href="/projects/{project.id}" title="Open" border="secondary">Open</ButtonLink>
		</Row>
	</Column>
</Card>

<style lang="scss">
	.blurred-underlay {
		position: absolute;
		margin: 0 0.8rem;
		padding-top: 0.5rem;
		top: 0;
		left: 0;
		width: calc(100% - 1.6rem);
		height: 100%;
		opacity: 0.2;
		filter: blur(0.05rem);
		overflow: hidden;
		pointer-events: none;
	}
	.project-dates {
		display: grid;
		padding: 0 0.5rem;
		margin-top: 0.5rem;
		gap: 0.2rem;
		grid-template-columns: 1fr 1fr;
		font-size: 0.8rem;
		color: var(--hint);
	}
	.description {
		padding: 0.5rem;
		background-color: transparent;
		transition: all 0.2s;
		border-radius: 0.4rem;
		overflow-wrap: anywhere;
		&:hover,
		&:focus {
			background-color: var(--primary-5);
			color: var(--secondary-text);
			filter: brightness(1.2);
		}
	}
	.title {
		font-size: 1.3rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		text-align: center;
		padding: 0.4rem;
		justify-content: center;
		border-radius: 0.4rem;
		background-color: transparent;
		transition: all 0.2s;
		&:hover,
		&:focus {
			background-color: var(--primary-5);
			color: var(--secondary-text);
			filter: brightness(1.2);
		}
	}
</style>
