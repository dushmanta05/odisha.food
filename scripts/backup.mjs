#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CMS_URL = (process.env.CMS_URL || 'http://127.0.0.1:5050').replace(/\/+$/, '');
const EMAIL = process.env.PB_ADMIN_EMAIL;
const PASSWORD = process.env.PB_ADMIN_PASSWORD;
const BACKUP_DIR = process.env.BACKUP_DIR || '/var/backups/odisha-food';
const KEEP_DAYS = Number(process.env.BACKUP_KEEP_DAYS || 14);
const REMOTE = process.env.BACKUP_REMOTE || '';

if (!EMAIL || !PASSWORD) {
	console.error('Set PB_ADMIN_EMAIL and PB_ADMIN_PASSWORD in the repo-root .env first.');
	process.exit(1);
}

async function api(method, endpoint, body, token) {
	const headers = { accept: 'application/json' };
	if (token) headers.Authorization = token;
	if (body !== undefined) headers['Content-Type'] = 'application/json';
	const response = await fetch(CMS_URL + endpoint, {
		method,
		headers,
		body: body === undefined ? undefined : JSON.stringify(body)
	});
	if (!response.ok) {
		throw new Error(`${method} ${endpoint} failed: ${response.status} ${await response.text()}`);
	}
	return response;
}

function pruneOldFiles(directory) {
	if (!fs.existsSync(directory)) return 0;
	const cutoff = Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000;
	let removed = 0;
	for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
		if (!entry.isFile()) continue;
		const file = path.join(directory, entry.name);
		if (fs.statSync(file).mtimeMs < cutoff) {
			fs.unlinkSync(file);
			removed += 1;
		}
	}
	return removed;
}

async function main() {
	const timestamp = new Date()
		.toISOString()
		.replace(/[-:]/g, '')
		.replace(/\.\d+Z$/, 'z')
		.toLowerCase();
	fs.mkdirSync(BACKUP_DIR, { recursive: true, mode: 0o700 });

	const auth = await (
		await api('POST', '/api/collections/_superusers/auth-with-password', {
			identity: EMAIL,
			password: PASSWORD
		})
	).json();
	if (!auth.token) throw new Error('PocketBase authentication returned no token');

	const backupName = `pb-${timestamp}.zip`;
	await api('POST', '/api/backups', { name: backupName }, auth.token);
	const fileTokenPayload = await (
		await api('POST', '/api/files/token', undefined, auth.token)
	).json();
	if (!fileTokenPayload.token) throw new Error('PocketBase returned no file token');
	const download = await api(
		'GET',
		`/api/backups/${encodeURIComponent(backupName)}?token=${encodeURIComponent(fileTokenPayload.token)}`
	);
	const backupFile = path.join(BACKUP_DIR, backupName);
	fs.writeFileSync(backupFile, Buffer.from(await download.arrayBuffer()), { mode: 0o600 });
	console.log(`[backup] saved ${backupFile} (SQLite database + uploaded media)`);

	try {
		await api('DELETE', `/api/backups/${encodeURIComponent(backupName)}`, undefined, auth.token);
	} catch (error) {
		console.warn(
			`[backup] could not remove server-side backup copy: ${error instanceof Error ? error.message : String(error)}`
		);
	}

	const removed = pruneOldFiles(BACKUP_DIR);
	if (removed > 0)
		console.log(`[backup] removed ${removed} backup file(s) older than ${KEEP_DAYS} days`);

	if (REMOTE) {
		console.log(`[backup] copying to ${REMOTE}`);
		const result = spawnSync('rclone', ['copy', BACKUP_DIR, REMOTE], { stdio: 'inherit' });
		if (result.status !== 0) throw new Error(`rclone copy failed with exit code ${result.status}`);
	}
	console.log('[backup] complete');
}

main().catch((error) => {
	console.error(`[backup] ${error instanceof Error ? error.message : String(error)}`);
	process.exit(1);
});
