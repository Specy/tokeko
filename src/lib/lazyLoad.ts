/**
 * Shares one initialization promise across callers while loading and once resolved.
 * If the load fails, the promise is cleared so the next caller can retry.
 */
export function lazyLoad<T>(load: () => Promise<T>): () => Promise<T> {
	let loading: Promise<T> | undefined;
	return () => {
		if (!loading) {
			loading = load();
			loading.catch(() => {
				loading = undefined;
			});
		}
		return loading;
	};
}
