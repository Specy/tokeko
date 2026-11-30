import { toast } from '#stores/toastStore';

export type Timer = ReturnType<typeof setTimeout>;

export function blobDownloader(blob: Blob, fileName: string) {
	const a = document.createElement('a');
	a.style.display = 'none';
	document.body.appendChild(a);
	a.href = URL.createObjectURL(blob);
	a.download = fileName;
	a.click();
	a.remove();
	URL.revokeObjectURL(a.href);
}

export function textDownloader(text: string, fileName: string) {
	blobDownloader(new Blob([text], { type: 'text/json' }), fileName);
}

export async function copyText(text: string, label: string): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
		toast.logPill(`${label} copied to clipboard`);
		return true;
	} catch (error) {
		console.error(error);
		toast.error(
			`Couldn't copy the ${label[0].toLowerCase()}${label.slice(1)} to the clipboard.`
		);
		return false;
	}
}
