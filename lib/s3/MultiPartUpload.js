// lib/s3MultipartUpload.js
import {
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
} from "@aws-sdk/client-s3";
import fs from "fs";
import { s3Client } from "./s3client";

export async function uploadLargeFile(path, key, contentType) {
  const Bucket = process.env.AWS_BUCKET_NAME;
  const fileStream = fs.createReadStream(path);
  const parts = [];
  const partSize = 5 * 1024 * 1024; // 5MB

  const createCmd = new CreateMultipartUploadCommand({ Bucket, Key: key, ContentType: contentType });
  const { UploadId } = await s3Client.send(createCmd);

  try {
    let partNumber = 1;
    let start = 0;
    const fileBuffer = fs.readFileSync(path);
    while (start < fileBuffer.length) {
      const end = Math.min(start + partSize, fileBuffer.length);
      const partCmd = new UploadPartCommand({
        Bucket,
        Key: key,
        UploadId,
        PartNumber: partNumber,
        Body: fileBuffer.slice(start, end),
      });

      const { ETag } = await s3Client.send(partCmd);
      parts.push({ PartNumber: partNumber, ETag });

      partNumber++;
      start = end;
    }

    const completeCmd = new CompleteMultipartUploadCommand({
      Bucket,
      Key: key,
      UploadId,
      MultipartUpload: { Parts: parts },
    });

    return await s3Client.send(completeCmd);
  } catch (err) {
    await s3Client.send(new AbortMultipartUploadCommand({ Bucket, Key: key, UploadId }));
    throw err;
  }
}
