import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'
import { mkdir, writeFile, unlink } from 'fs/promises'
import { resolve } from 'path'
export const storage = resolve(process.env.MEDIA_DIR || '.data/media')
const bucket = process.env.MEDIA_BUCKET
const client = bucket
  ? new S3Client({
      region: process.env.AWS_REGION || 'us-east-1',
      endpoint: process.env.S3_ENDPOINT,
      forcePathStyle: !!process.env.S3_ENDPOINT,
    })
  : null
export async function put(filename: string, file: any) {
  if (!client) {
    await mkdir(storage, { recursive: true })
    await writeFile(resolve(storage, filename), file.buffer, { flag: 'wx' })
    return '/api/files/' + filename
  }
  if (!process.env.MEDIA_BASE_URL) throw Error('MEDIA_BASE_URL is required')
  const url = new URL(filename, process.env.MEDIA_BASE_URL.replace(/\/?$/, '/'))
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: filename,
      Body: file.buffer,
      ContentType: file.mimetype,
      CacheControl: 'public,max-age=31536000,immutable',
    }),
  )
  return url.href
}
export async function remove(filename: string) {
  if (client)
    await client.send(
      new DeleteObjectCommand({ Bucket: bucket, Key: filename }),
    )
  else await unlink(resolve(storage, filename))
}
