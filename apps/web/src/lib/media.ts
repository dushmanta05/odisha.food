import { env } from './env';

export function mediaUrl(relativePath: string | null | undefined): string | null {
	if (!relativePath) return null;
	return `${env.mediaBaseUrl}/${relativePath}`;
}

export function mediaRef(
	collectionId: string,
	recordId: string,
	filename: string | null | undefined
): string | null {
	if (!filename) return null;
	const parts = [collectionId, recordId, filename].map(encodeURIComponent);
	return parts.join('/');
}
