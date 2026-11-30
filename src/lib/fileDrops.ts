import { toast } from '#stores/toastStore';

let draggingFromPage = false;
if (typeof window !== 'undefined') {
	window.addEventListener('dragstart', () => (draggingFromPage = true), true);
	window.addEventListener('dragend', () => (draggingFromPage = false), true);
	window.addEventListener('drop', () => setTimeout(() => (draggingFromPage = false)), true);
}

export function carriesComputerFiles(event: DragEvent): boolean {
	return !draggingFromPage && !!event.dataTransfer?.types.includes('Files');
}

export function droppedFiles(transfer: DataTransfer): File[] {
	const files: File[] = [];
	for (const item of transfer.items) {
		if (item.kind !== 'file') continue;
		const file = item.getAsFile();
		if (!file) continue;
		if (item.webkitGetAsEntry?.()?.isDirectory) {
			toast.error(`${file.name} is a folder: drop the files in it instead`);
			continue;
		}
		files.push(file);
	}
	return files;
}
