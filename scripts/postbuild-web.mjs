#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function holdFromEnvFile() {
	const file = path.resolve('../../.env');
	if (!fs.existsSync(file)) return '';
	for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
		const match = line.match(/^\s*PUBLIC_LAUNCH_HOLD\s*=\s*(.*)\s*$/);
		if (match) return match[1].replace(/^["']|["']$/g, '').trim();
	}
	return '';
}

const hold = (process.env.PUBLIC_LAUNCH_HOLD ?? holdFromEnvFile()).trim() === '1';

function run(command, args) {
	const result = spawnSync(command, args, { stdio: 'inherit' });
	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}
}

if (hold) {
	run('node', ['../../scripts/verify-dist.mjs', '--hold']);
	console.log('Coming-soon hold build verified.');
} else {
	run('pnpm', ['exec', 'pagefind', '--site', 'dist']);
	run('node', ['../../scripts/verify-dist.mjs']);
}
