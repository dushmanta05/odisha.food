import {
	DeleteObjectCommand,
	HeadObjectCommand,
	ListObjectsV2Command,
	PutObjectCommand,
	S3Client
} from '@aws-sdk/client-s3';

export interface PutOptions {
	contentType: string;
	cacheControl: string;
}

export interface MediaStorage {
	put(key: string, body: Uint8Array, options: PutOptions): Promise<void>;
	exists(key: string): Promise<boolean>;
	list(prefix?: string): Promise<string[]>;
	delete(key: string): Promise<void>;
}

export interface S3StorageOptions {
	endpoint: string;
	bucket: string;
	region: string;
	accessKeyId: string;
	secretAccessKey: string;
	forcePathStyle?: boolean;
}

export function createS3Storage(options: S3StorageOptions): MediaStorage {
	const client = new S3Client({
		endpoint: options.endpoint,
		region: options.region,
		forcePathStyle: options.forcePathStyle ?? true,
		credentials: {
			accessKeyId: options.accessKeyId,
			secretAccessKey: options.secretAccessKey
		}
	});
	const Bucket = options.bucket;

	return {
		async put(key, body, putOptions) {
			await client.send(
				new PutObjectCommand({
					Bucket,
					Key: key,
					Body: body,
					ContentType: putOptions.contentType,
					CacheControl: putOptions.cacheControl
				})
			);
		},
		async exists(key) {
			try {
				await client.send(new HeadObjectCommand({ Bucket, Key: key }));
				return true;
			} catch (error) {
				const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata
					?.httpStatusCode;
				const name = (error as { name?: string }).name;
				if (status === 404 || name === 'NotFound' || name === 'NoSuchKey') return false;
				throw error;
			}
		},
		async list(prefix = '') {
			const keys: string[] = [];
			let continuationToken: string | undefined;
			do {
				const response = await client.send(
					new ListObjectsV2Command({
						Bucket,
						Prefix: prefix,
						ContinuationToken: continuationToken
					})
				);
				for (const item of response.Contents ?? []) {
					if (item.Key) keys.push(item.Key);
				}
				continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
			} while (continuationToken);
			return keys;
		},
		async delete(key) {
			await client.send(new DeleteObjectCommand({ Bucket, Key: key }));
		}
	};
}
