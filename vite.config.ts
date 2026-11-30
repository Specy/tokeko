import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import wasm from 'vite-plugin-wasm';
import Icons from 'unplugin-icons/vite';
export default defineConfig({
	server: {
		port: 3000
	},
	plugins: [
		sveltekit({
			adapter: adapter({ fallback: '404.html' }),
			preprocess: vitePreprocess()
		}),
		Icons({
			compiler: 'svelte'
		}),
		wasm()
	],

	optimizeDeps: {
		exclude: ['@specy/dotlr']
	}
});
