import lzstring from 'lz-string';
import { PARSER_TYPES, type ParserType } from '#src/routes/projects/[projectId]/projectStore';
import { createProject, projectStore, type Project } from '#stores/userProjectsStore';
import { toast } from '#stores/toastStore';

export const IMPORTABLE_FILES = '**.tokeko** project files.';

export class ProjectImportError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'ProjectImportError';
	}
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value);
}

function isParserType(value: unknown): value is ParserType {
	return typeof value === 'string' && (PARSER_TYPES as readonly string[]).includes(value);
}

function parseBooleanRecord<T extends Record<string, boolean>>(
	raw: unknown,
	defaults: T,
	fieldName: string
): T {
	if (raw === undefined) return { ...defaults };
	if (!isPlainObject(raw)) {
		throw new ProjectImportError(`Invalid project data: "${fieldName}" must be an object.`);
	}
	const result = { ...defaults };
	for (const key of Object.keys(defaults) as (keyof T)[]) {
		const value = raw[key as string];
		if (value === undefined) continue;
		if (typeof value !== 'boolean') {
			throw new ProjectImportError(
				`Invalid project data: "${fieldName}.${String(key)}" must be a boolean.`
			);
		}
		result[key] = value as T[keyof T];
	}
	return result;
}

function parseOptions(raw: unknown, defaults: Project['options']): Project['options'] {
	if (raw === undefined) return { ...defaults };
	if (!isPlainObject(raw)) {
		throw new ProjectImportError('Invalid project data: "options" must be an object.');
	}
	const result: Project['options'] = { ...defaults };
	const booleanKeys = [
		'columnFirstAndFollow',
		'noAposInParseTrace',
		'noAposInAutomaton',
		'noAposInParsingTable',
		'showAutomatonAsGraph'
	] as const;

	for (const key of booleanKeys) {
		const value = raw[key];
		if (value === undefined) continue;
		if (typeof value !== 'boolean') {
			throw new ProjectImportError(`Invalid project data: "options.${key}" must be a boolean.`);
		}
		result[key] = value;
	}

	if (raw.mode !== undefined) {
		if (raw.mode !== 'tokens' && raw.mode !== 'code') {
			throw new ProjectImportError(
				'Invalid project data: "options.mode" must be "tokens" or "code".'
			);
		}
		result.mode = raw.mode;
	}

	return result;
}

/**
 * Validates an untrusted object (from a `.tokeko` file or share link) and returns a normalized
 * `Project`. Rejects empty objects, primitives, and malformed fields.
 */
export function parseProjectPayload(raw: unknown): Project {
	if (!isPlainObject(raw)) {
		throw new ProjectImportError('Invalid project file: expected a JSON object.');
	}

	if (typeof raw.grammar !== 'string') {
		throw new ProjectImportError('Invalid project file: missing a "grammar" field.');
	}

	const hasProjectContent =
		typeof raw.content === 'string' ||
		typeof raw.code === 'string' ||
		typeof raw.name === 'string';
	if (!hasProjectContent) {
		throw new ProjectImportError('Invalid project file: missing project fields.');
	}

	const defaults = createProject();

	if (raw.version !== undefined && !isFiniteNumber(raw.version)) {
		throw new ProjectImportError('Invalid project file: "version" must be a number.');
	}
	if (raw.name !== undefined && typeof raw.name !== 'string') {
		throw new ProjectImportError('Invalid project file: "name" must be a string.');
	}
	if (raw.description !== undefined && typeof raw.description !== 'string') {
		throw new ProjectImportError('Invalid project file: "description" must be a string.');
	}
	if (raw.content !== undefined && typeof raw.content !== 'string') {
		throw new ProjectImportError('Invalid project file: "content" must be a string.');
	}
	if (raw.code !== undefined && typeof raw.code !== 'string') {
		throw new ProjectImportError('Invalid project file: "code" must be a string.');
	}
	if (raw.parserType !== undefined && !isParserType(raw.parserType)) {
		throw new ProjectImportError('Invalid project file: unsupported "parserType".');
	}
	if (raw.createdAt !== undefined && !isFiniteNumber(raw.createdAt)) {
		throw new ProjectImportError('Invalid project file: "createdAt" must be a number.');
	}
	if (raw.updatedAt !== undefined && !isFiniteNumber(raw.updatedAt)) {
		throw new ProjectImportError('Invalid project file: "updatedAt" must be a number.');
	}

	const now = Date.now();
	return {
		version: isFiniteNumber(raw.version) ? raw.version : defaults.version,
		id: '',
		name: typeof raw.name === 'string' && raw.name.trim() !== '' ? raw.name : defaults.name,
		description: typeof raw.description === 'string' ? raw.description : defaults.description,
		createdAt: isFiniteNumber(raw.createdAt) ? raw.createdAt : now,
		updatedAt: isFiniteNumber(raw.updatedAt) ? raw.updatedAt : now,
		grammar: raw.grammar,
		content: typeof raw.content === 'string' ? raw.content : defaults.content,
		code: typeof raw.code === 'string' ? raw.code : defaults.code,
		parserType: isParserType(raw.parserType) ? raw.parserType : defaults.parserType,
		keepOpen: parseBooleanRecord(raw.keepOpen, defaults.keepOpen, 'keepOpen'),
		options: parseOptions(raw.options, defaults.options)
	};
}

export function parseProjectJson(text: string): Project {
	let parsed: unknown;
	try {
		parsed = JSON.parse(text);
	} catch {
		throw new ProjectImportError('The file is not valid JSON.');
	}
	return parseProjectPayload(parsed);
}

export function parseSharedProject(encoded: string | null): Project {
	if (!encoded) {
		throw new ProjectImportError('The share link is missing its project data.');
	}
	const decompressed = lzstring.decompressFromEncodedURIComponent(encoded);
	if (!decompressed) {
		throw new ProjectImportError('The share link could not be decoded.');
	}
	const project = parseProjectJson(decompressed);
	project.id = 'share';
	return project;
}

/** Validates JSON text and saves the project in a single IndexedDB write. */
export async function importProjectFromText(
	text: string,
	options: { fileName?: string; silentSuccess?: boolean } = {}
): Promise<Project | undefined> {
	let parsed: Project;
	try {
		parsed = parseProjectJson(text);
	} catch (error) {
		console.error(error);
		const prefix = options.fileName ? `Couldn't import "${options.fileName}": ` : '';
		const message =
			error instanceof ProjectImportError ? error.message : 'Failed to import project.';
		toast.error(`${prefix}${message}`, 6000);
		return undefined;
	}

	try {
		const saved = await projectStore.importProject(parsed);
		if (!options.silentSuccess) {
			toast.logPill(`Project "${saved.name}" imported!`);
		}
		return saved;
	} catch (error) {
		console.error(error);
		const prefix = options.fileName ? `Couldn't save "${options.fileName}": ` : '';
		toast.error(`${prefix}Could not save the imported project in the browser.`, 6000);
		return undefined;
	}
}

/**
 * Shared importer for the file picker, drag-and-drop, and installed-app file launches.
 * Validates each file before saving and stores each imported copy in a single write.
 */
export async function importProjectFiles(files: readonly File[]): Promise<Project[]> {
	const imported: Project[] = [];
	const batch = files.length > 1;
	for (const file of files) {
		let text: string;
		try {
			text = await file.text();
		} catch (error) {
			console.error(error);
			toast.error(`Couldn't read "${file.name}".`, 6000);
			continue;
		}
		const saved = await importProjectFromText(text, {
			fileName: file.name,
			silentSuccess: batch
		});
		if (saved) imported.push(saved);
	}
	if (batch && imported.length > 0) {
		toast.logPill(`Imported ${imported.length} project${imported.length === 1 ? '' : 's'}`);
	}
	return imported;
}
