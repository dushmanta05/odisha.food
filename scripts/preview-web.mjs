#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function portFromEnvFile() {
	const file = path.join(ROOT, '.env');
	if (!fs.existsSync(file)) return '';
	for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
		const match = line.match(/^\s*PREVIEW_PORT\s*=\s*(.*)\s*$/);
		if (match) return match[1].replace(/^["']|["']$/g, '').trim();
	}
	return '';
}

const port = (process.env.PREVIEW_PORT ?? portFromEnvFile() ?? '').trim() || '4301';
const args = [
	'--filter',
	'web',
	'exec',
	'astro',
	'preview',
	'--port',
	port,
	...process.argv.slice(2)
];
const child = spawn('pnpm', args, { cwd: ROOT, stdio: 'inherit' });
child.on('exit', (code, signal) => {
	if (signal) process.kill(process.pid, signal);
	else process.exit(code ?? 1);
});
