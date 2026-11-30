import { db } from '#src/lib/db';
import { get, writable } from 'svelte/store';
import { PARSER_TYPES, type ParserType } from '#src/routes/projects/[projectId]/projectStore';

export type Project = {
	version: number;
	id: string;
	name: string;
	description: string;
	createdAt: number;
	updatedAt: number;
	grammar: string;
	code: string;
	content: string;
	parserType: ParserType;
	keepOpen: {
		grammar: boolean;
		firstAndFollow: boolean;
		automaton: boolean;
		parsingTable: boolean;
		parseTrace: boolean;
	};
	options: {
		columnFirstAndFollow: boolean;
		noAposInParseTrace: boolean;
		noAposInAutomaton: boolean;
		noAposInParsingTable: boolean;
		showAutomatonAsGraph: boolean;
		mode: 'tokens' | 'code';
	};
};

export type ProjectDetailsPatch = Partial<Pick<Project, 'name' | 'description'>>;

const byUpdated = (a: Project, b: Project) => b.updatedAt - a.updatedAt;

export function validateProject(project: Partial<Project>): Project {
	const defaultProject = createProject();
	const merged: Project = {
		...defaultProject,
		...project,
		options: { ...defaultProject.options, ...project.options },
		keepOpen: { ...defaultProject.keepOpen, ...project.keepOpen }
	};
	if (!PARSER_TYPES.includes(merged.parserType)) {
		merged.parserType = defaultProject.parserType;
	}
	return merged;
}

export function createProject(): Project {
	const now = Date.now();
	return {
		version: 1,
		id: '',
		name: 'Unnamed',
		description: '',
		createdAt: now,
		updatedAt: now,
		content: `10+20-40`,
		code: `
const parseResult = PARSE("10+20-40")
if(!parseResult.ok) throw parseResult.val

const tree = parseResult.val.tree
console.log(tree)`,
		grammar: `P -> E

E -> E '+' T
E -> E '-' T
E -> T

T -> %num

%num -> /[0-9]+/`,
		parserType: 'LALR',
		keepOpen: {
			grammar: false,
			firstAndFollow: false,
			automaton: false,
			parsingTable: false,
			parseTrace: false
		},
		options: {
			columnFirstAndFollow: false,
			noAposInParseTrace: true,
			noAposInAutomaton: true,
			noAposInParsingTable: true,
			showAutomatonAsGraph: false,
			mode: 'tokens'
		}
	};
}

type UserProjectsStore = {
	initialized: boolean;
	loadFailed: boolean;
	projects: Project[];
};

export function createProjectStore() {
	const { subscribe, update } = writable<UserProjectsStore>({
		initialized: false,
		loadFailed: false,
		projects: []
	});

	/** Latest in-flight IndexedDB write per project so reads wait for flushed saves. */
	const localWrites = new Map<string, Promise<unknown>>();

	async function settled(id?: string) {
		const pending = id === undefined ? [...localWrites.values()] : [localWrites.get(id)];
		await Promise.allSettled(pending);
	}

	function trackWrite<T>(id: string, write: Promise<T>): Promise<T> {
		localWrites.set(id, write);
		void write.finally(() => {
			if (localWrites.get(id) === write) {
				localWrites.delete(id);
			}
		});
		return write;
	}

	function upsertListed(project: Project) {
		update((store) => {
			if (!store.initialized) return store;
			const next = [...store.projects.filter((p) => p.id !== project.id), project].sort(byUpdated);
			return { ...store, projects: next };
		});
	}

	async function syncProjectsWithStore(): Promise<Project[]> {
		await settled();
		try {
			const loaded = (await db.loadProjects()).map(validateProject).sort(byUpdated);
			update(() => ({
				initialized: true,
				loadFailed: false,
				projects: loaded
			}));
			return loaded;
		} catch (error) {
			console.error(error);
			update((store) => ({
				...store,
				initialized: true,
				loadFailed: true
			}));
			return get({ subscribe }).projects;
		}
	}

	async function createNewProject(name: string, description: string): Promise<Project> {
		const project = createProject();
		project.name = name || 'Unnamed';
		project.description = description;
		const saved = validateProject(await db.saveProject(project));
		upsertListed(saved);
		return saved;
	}

	/** Stores a validated project copy in a single IndexedDB write with a fresh id. */
	async function importProject(project: Project): Promise<Project> {
		const normalized = validateProject({
			...project,
			id: '',
			updatedAt: Date.now()
		});
		const saved = validateProject(await db.saveProject(normalized));
		upsertListed(saved);
		return saved;
	}

	/** Writes only the supplied fields to IndexedDB without overwriting untouched fields. */
	function updateProject(
		id: string,
		fields: Partial<Omit<Project, 'id'>>
	): Promise<Project> {
		const { id: _ignored, ...patch } = fields as Partial<Project>;
		void _ignored;
		const write = db.updateProject(id, patch).then((stored) => {
			const normalized = validateProject(stored);
			upsertListed(normalized);
			return normalized;
		});
		return trackWrite(id, write);
	}

	/** Updates only a project's name and/or description in IndexedDB. */
	async function updateProjectDetails(
		id: string,
		details: ProjectDetailsPatch
	): Promise<Project | undefined> {
		const patch: ProjectDetailsPatch = {};
		if (details.name !== undefined) patch.name = details.name;
		if (details.description !== undefined) patch.description = details.description;
		if (patch.name === undefined && patch.description === undefined) {
			return undefined;
		}
		await settled(id);
		return updateProject(id, patch);
	}

	async function deleteProject(id: string) {
		await settled(id);
		await db.deleteProject(id);
		update((store) => ({
			...store,
			projects: store.projects.filter((p) => p.id !== id)
		}));
	}

	/** Reads a single project directly from IndexedDB after any in-flight save settles. */
	async function getProject(id: string): Promise<Project | undefined> {
		await settled(id);
		const stored = await db.getProject(id);
		return stored ? validateProject(stored) : undefined;
	}

	function isInitialized() {
		return get({ subscribe }).initialized;
	}

	return {
		subscribe,
		settled,
		isInitialized,
		createNewProject,
		importProject,
		updateProject,
		updateProjectDetails,
		syncProjectsWithStore,
		deleteProject,
		getProject
	};
}

export const projectStore = createProjectStore();
