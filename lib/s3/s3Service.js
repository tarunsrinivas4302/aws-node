// lib/s3Service.js
import {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  CopyObjectCommand,
  HeadObjectCommand,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "./s3client";

const Bucket = process.env.AWS_BUCKET_NAME;

export class S3Service {
  static async uploadFile({ key, body, contentType }) {
    const cmd = new PutObjectCommand({ Bucket, Key: key, Body: body, ContentType: contentType });
    return s3Client.send(cmd);
  }

  static async generateUploadUrl({ key, contentType, expiresIn = 3600 }) {
    const cmd = new PutObjectCommand({ Bucket, Key: key, ContentType: contentType });
    return getSignedUrl(s3Client, cmd, { expiresIn });
  }

  static async generateDownloadUrl({ key, expiresIn = 3600 }) {
    const cmd = new GetObjectCommand({ Bucket, Key: key });
    return getSignedUrl(s3Client, cmd, { expiresIn });
  }

  static async deleteFile(key) {
    return s3Client.send(new DeleteObjectCommand({ Bucket, Key: key }));
  }

  static async deleteFiles(keys = []) {
    return s3Client.send(
      new DeleteObjectsCommand({
        Bucket,
        Delete: { Objects: keys.map((key) => ({ Key: key })) },
      })
    );
  }

  static async moveFile(sourceKey, destinationKey) {
    await s3Client.send(
      new CopyObjectCommand({
        Bucket,
        CopySource: `${Bucket}/${sourceKey}`,
        Key: destinationKey,
      })
    );
    await this.deleteFile(sourceKey);
  }

  static async listFiles(prefix) {
    const cmd = new ListObjectsV2Command({ Bucket, Prefix: prefix });
    const res = await s3Client.send(cmd);
    return res.Contents || [];
  }

  static async getFileMetadata(key) {
    return s3Client.send(new HeadObjectCommand({ Bucket, Key: key }));
  }
}
