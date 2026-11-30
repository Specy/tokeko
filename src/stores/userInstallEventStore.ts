import {writable} from "svelte/store";


export type InstallPromptEvent = Event & { prompt: () => Promise<unknown> };

export const installEventStore = writable<InstallPromptEvent | null>(null);
