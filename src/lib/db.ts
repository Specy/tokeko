import type { Project } from '#stores/userProjectsStore';
import Dexie from 'dexie';
import type { Table } from 'dexie';

export type SerializedProject = Project;

function createUuid(): string {
	const bytes = crypto.getRandomValues(new Uint32Array(4));
	return [...bytes].map((b) => b.toString(16)).join('');
}

class TokekoDb extends Dexie {
	projects: Table<SerializedProject, string>;

	public constructor() {
		super('tokeko_db');
		this.version(1).stores({
			projects: 'id'
		});
	}

	public async saveProject(project: Project): Promise<Project> {
		const id = createUuid();
		const toStore: Project = { ...project, id };
		await this.projects.put(toStore);
		return toStore;
	}

	public async loadProjects(): Promise<Project[]> {
		return await this.projects.toArray();
	}

	public async deleteProject(id: string) {
		await this.projects.delete(id);
	}

	public async getProject(id: string): Promise<Project | undefined> {
		return await this.projects.get(id);
	}

	public async updateProject(
		id: string,
		fields: Partial<Omit<Project, 'id'>>
	): Promise<Project> {
		const patch: Partial<Omit<Project, 'id'>> = {
			...fields,
			updatedAt: Date.now()
		};
		const updated = await this.projects.update(id, patch);
		if (updated === 0) {
			throw new Error('Project not found');
		}
		const stored = await this.projects.get(id);
		if (!stored) {
			throw new Error('Project not found');
		}
		return stored;
	}
}

export const db = new TokekoDb();
