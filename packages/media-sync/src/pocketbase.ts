export interface SourceAsset {
	key: string;
	collectionId: string;
	collectionName: string;
	recordId: string;
	filename: string;
	bytes: Uint8Array;
}

export interface MediaSource {
	listAssets(): Promise<SourceAsset[]>;
}

export interface PocketBaseSourceOptions {
	cmsUrl: string;
	email: string;
	password: string;
	fetchImpl?: typeof fetch;
}

interface PocketBaseList<T> {
	items: T[];
	totalPages?: number;
}

interface PocketBaseField {
	name: string;
	type: string;
}

interface PocketBaseCollection {
	id: string;
	name: string;
	fields?: PocketBaseField[];
}

type PocketBaseRecord = Record<string, unknown> & { id: string };

function fileNames(value: unknown): string[] {
	if (typeof value === 'string') return value ? [value] : [];
	if (Array.isArray(value)) {
		return value.filter((item): item is string => typeof item === 'string' && item.length > 0);
	}
	return [];
}

function relatedIds(value: unknown): string[] {
	if (typeof value === 'string') return value ? [value] : [];
	if (Array.isArray(value)) {
		return value
			.map((item) => (typeof item === 'string' ? item : (item as { id?: string })?.id))
			.filter((item): item is string => typeof item === 'string' && item.length > 0);
	}
	if (value && typeof value === 'object' && typeof (value as { id?: string }).id === 'string') {
		return [(value as { id: string }).id];
	}
	return [];
}

export class PocketBaseSource implements MediaSource {
	private readonly cmsUrl: string;
	private readonly email: string;
	private readonly password: string;
	private readonly fetchImpl: typeof fetch;
	private token = '';

	constructor(options: PocketBaseSourceOptions) {
		this.cmsUrl = options.cmsUrl.replace(/\/+$/, '');
		this.email = options.email;
		this.password = options.password;
		this.fetchImpl = options.fetchImpl ?? fetch;
	}

	private async request(path: string, init: RequestInit = {}, token = ''): Promise<Response> {
		const headers = new Headers(init.headers);
		if (token) headers.set('Authorization', token);
		const response = await this.fetchImpl(`${this.cmsUrl}${path}`, { ...init, headers });
		if (!response.ok) {
			const body = await response.text().catch(() => '');
			throw new Error(
				`PocketBase ${init.method ?? 'GET'} ${path} failed: ${response.status} ${body.slice(0, 200)}`
			);
		}
		return response;
	}

	private async authenticate(): Promise<void> {
		if (this.token) return;
		const response = await this.request('/api/collections/_superusers/auth-with-password', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ identity: this.email, password: this.password })
		});
		const payload = (await response.json()) as { token?: string };
		if (!payload.token) throw new Error('PocketBase authentication returned no token');
		this.token = payload.token;
	}

	private async listPages<T>(path: string): Promise<T[]> {
		const items: T[] = [];
		let page = 1;
		for (;;) {
			const separator = path.includes('?') ? '&' : '?';
			const response = await this.request(
				`${path}${separator}page=${page}&perPage=200`,
				{},
				this.token
			);
			const payload = (await response.json()) as PocketBaseList<T>;
			items.push(...payload.items);
			const totalPages = payload.totalPages ?? 1;
			if (page >= totalPages) break;
			page += 1;
		}
		return items;
	}

	private async downloadFile(
		collectionId: string,
		recordId: string,
		filename: string
	): Promise<Uint8Array> {
		const path = `/api/files/${encodeURIComponent(collectionId)}/${encodeURIComponent(recordId)}/${encodeURIComponent(filename)}`;
		const response = await this.request(path, {}, this.token);
		return new Uint8Array(await response.arrayBuffer());
	}

	async listAssets(): Promise<SourceAsset[]> {
		await this.authenticate();
		const collections = await this.listPages<PocketBaseCollection>('/api/collections');
		const fileCollections = collections.filter(
			(collection) =>
				!collection.name.startsWith('_') &&
				(collection.fields ?? []).some((field) => field.type === 'file')
		);

		const foodsCollection = collections.find((collection) => collection.name === 'foods');
		let publishedFoodIds: Set<string> | null = null;
		if (foodsCollection) {
			const foods = await this.listPages<PocketBaseRecord>(
				`/api/collections/${encodeURIComponent(foodsCollection.id)}/records`
			);
			publishedFoodIds = new Set(
				foods.filter((record) => record.status === 'published').map((record) => record.id)
			);
		}

		const assets: SourceAsset[] = [];
		for (const collection of fileCollections) {
			const fileFields = (collection.fields ?? [])
				.filter((field) => field.type === 'file')
				.map((field) => field.name);
			const records = await this.listPages<PocketBaseRecord>(
				`/api/collections/${encodeURIComponent(collection.id)}/records`
			);
			for (const record of records) {
				if (collection.name === 'foods' && record.status !== 'published') continue;
				if (
					collection.name !== 'foods' &&
					collection.name !== 'districts' &&
					collection.name !== 'ingredients' &&
					collection.name !== 'festivals' &&
					publishedFoodIds &&
					record.food !== undefined
				) {
					const linked = relatedIds(record.food);
					if (linked.length > 0 && !linked.some((id) => publishedFoodIds.has(id))) continue;
				}
				for (const field of fileFields) {
					for (const filename of fileNames(record[field])) {
						const key = `${collection.id}/${record.id}/${filename}`;
						const bytes = await this.downloadFile(collection.id, record.id, filename);
						assets.push({
							key,
							collectionId: collection.id,
							collectionName: collection.name,
							recordId: record.id,
							filename,
							bytes
						});
					}
				}
			}
		}
		return assets.sort((a, b) => a.key.localeCompare(b.key));
	}
}
