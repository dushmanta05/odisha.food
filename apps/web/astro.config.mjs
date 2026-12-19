import path from 'node:path';
import { fileURLToPath } from 'node:url';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const env = loadEnv(process.env.NODE_ENV || 'development', ROOT, '');
const cmsUrl = env.CMS_URL || 'http://127.0.0.1:5050';
const apiProxy = { '/api': { target: cmsUrl, changeOrigin: true } };

export default defineConfig({
	output: 'static',
	site: env.SITE_URL || 'https://odisha.food',
	integrations: [svelte()],
	vite: {
		envDir: ROOT,
		envPrefix: ['PUBLIC_', 'CMS_', 'MEDIA_', 'SITE_'],
		server: { proxy: apiProxy },
		preview: { proxy: apiProxy },
		plugins: [tailwindcss()]
	}
});
