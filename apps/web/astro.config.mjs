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
const launchHold = (process.env.PUBLIC_LAUNCH_HOLD ?? env.PUBLIC_LAUNCH_HOLD ?? '').trim() === '1';
const devPort = Number(env.DEV_PORT) > 0 ? Number(env.DEV_PORT) : 4300;
const previewPort = Number(env.PREVIEW_PORT) > 0 ? Number(env.PREVIEW_PORT) : 4301;

export default defineConfig({
	output: 'static',
	srcDir: launchHold ? './src-hold' : './src',
	site: env.SITE_URL || 'https://odisha.food',
	server: { port: devPort },
	integrations: [svelte()],
	vite: {
		envDir: ROOT,
		envPrefix: ['PUBLIC_', 'CMS_', 'MEDIA_', 'SITE_'],
		server: { proxy: apiProxy },
		preview: { port: previewPort, proxy: apiProxy },
		plugins: [tailwindcss()]
	}
});
