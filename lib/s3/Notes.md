###  Most Commonly Used S3 Commands in Production

| Command                | Use                                                       |
| ---------------------- | --------------------------------------------------------- |
| `PutObjectCommand`     | Upload file (via SDK or signed URL)                       |
| `GetObjectCommand`     | Download file                                             |
| `DeleteObjectCommand`  | Delete a file                                             |
| `getSignedUrl()`       | Generate time-limited access for secure uploads/downloads |
| `ListBucketsCommand`   | Admin/debug - list buckets                                |
| `ListObjectsV2Command` | List files in a folder/prefix                             |
| `HeadObjectCommand`    | Check if object exists, get metadata                      |
| `DeleteObjectsCommand` | Bulk file deletion                                        |
| `CopyObjectCommand`    | Rename or move a file (S3 lacks true “rename”)            |
| `CreateMultipartUploadCommand` + `UploadPartCommand` + `CompleteMultipartUploadCommand` | For **large file uploads** (>5MB chunks) efficiently.                 |
| `AbortMultipartUploadCommand`                                                           | Clean up failed/incomplete large uploads                              |
| `PutBucketPolicyCommand`                                                                | Manage bucket-wide access policies                                    |
| `PutBucketCorsCommand`                                                                  | Configure CORS to allow browser uploads                               |
| `PutObjectAclCommand`                                                                   | Set public/private access at object level                             |
| `GetBucketLocationCommand`                                                              | Determine bucket region (if you work across multiple regions)         |
| `RestoreObjectCommand`                                                                  | Retrieve from Glacier/Deep Archive (for archival retrieval use cases) |


##### Additional Non-SDK Functions Commonly used in Nodejs Apps
| Utility                        | Use                                                      |
| ------------------------------ | -------------------------------------------------------- |
| `mime-types` (lib)             | Auto-detect file content type before upload              |
| `sharp` (lib)                  | Image resizing before uploading to S3                    |
| `stream.Readable`              | Stream objects directly from/to S3 for memory efficiency |
| `getSignedUrl` (for PUT & GET) | Pre-signed URLs for secure frontend file handling        |



#### When to use What ?

| Use Case                              | Command(s)                                  |
| ------------------------------------- | ------------------------------------------- |
| Upload normal file                    | `PutObjectCommand` or `getSignedUrl(Put)`   |
| Upload large file                     | `CreateMultipartUploadCommand` series       |
| Show image/file in frontend securely  | `getSignedUrl(Get)`                         |
| Delete one file                       | `DeleteObjectCommand`                       |
| Delete multiple files                 | `DeleteObjectsCommand`                      |
| Move or rename a file                 | `CopyObjectCommand` + `DeleteObjectCommand` |
| List all files in a folder            | `ListObjectsV2Command`                      |
| Check if file exists before accessing | `HeadObjectCommand`                         |
| Upload via HTML Form                  | `CreatePresignedPost`                       |


#### Connecting Through Nodejs APP

``` js
// lib/s3Client.js
import { S3Client } from "@aws-sdk/client-s3";
import dotenv from "dotenv";
dotenv.config();

export const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

```

#### Common File Operations
```js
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
import { s3Client } from "./s3Client.js";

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
```

#### Multipart Upload (Large Files) 

```js
// lib/s3MultipartUpload.js
import {
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
} from "@aws-sdk/client-s3";
import fs from "fs";
import { s3Client } from "./s3Client.js";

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
```

#### Streaming Files (Node.js Efficient Memory Usage) 

```js
// server route example
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { s3Client } from "./lib/s3Client.js";

export async function streamS3File(req, res) {
  const command = new GetObjectCommand({
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: req.params.key,
  });

  const data = await s3Client.send(command);
  res.setHeader("Content-Type", data.ContentType);
  data.Body.pipe(res); // streaming!
}
```

#### Frontend React Example (Signed Upload)
``` js
// utils/s3Upload.js
export async function uploadToS3(file, userId) {
  const res = await fetch(`/api/get-upload-url`, {
    method: "POST",
    body: JSON.stringify({ filename: file.name, userId, contentType: file.type }),
  });

  const { url, key } = await res.json();
  await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });

  return key;
}

```
### Index File For All API endpoints
```js
// server/app.js
import express from "express";
import multer from "multer";
import fs from "fs";
import { S3Service } from "./lib/s3Service.js";
import { uploadLargeFile } from "./lib/s3MultipartUpload.js";
import dotenv from "dotenv";
dotenv.config();

const app = express();
const upload = multer({ dest: "uploads/" });
app.use(express.json());

app.get("/file/:key", async (req, res) => {
  try {
    const command = await S3Service.generateDownloadUrl({ key: req.params.key });
    res.json({ url: command });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/upload-url", async (req, res) => {
  try {
    const { filename, userId, contentType } = req.body;
    const key = `uploads/${userId}/${Date.now()}-${filename}`;
    const url = await S3Service.generateUploadUrl({ key, contentType });
    res.json({ url, key });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const { userId } = req.body;
    const file = req.file;
    const key = `uploads/${userId}/${Date.now()}-${file.originalname}`;
    const body = fs.readFileSync(file.path);

    await S3Service.uploadFile({ key, body, contentType: file.mimetype });
    fs.unlinkSync(file.path);
    res.json({ key });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/upload-large", upload.single("file"), async (req, res) => {
  try {
    const { userId } = req.body;
    const file = req.file;
    const key = `uploads/${userId}/large-${Date.now()}-${file.originalname}`;

    await uploadLargeFile(file.path, key, file.mimetype);
    fs.unlinkSync(file.path);
    res.json({ key });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete("/delete/:key", async (req, res) => {
  try {
    await S3Service.deleteFile(req.params.key);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

```


### Reference Notes (Concept Summary)
| Concept              | Explanation                                                                        |
| -------------------- | ---------------------------------------------------------------------------------- |
| **PutObject**        | Upload a file. Use `getSignedUrl` for frontend upload.                             |
| **GetObject**        | Download a file. Use `getSignedUrl` to share securely.                             |
| **Multipart Upload** | Break large files (>5MB) into chunks for efficient upload.                         |
| **CopyObject**       | Move/rename files within S3.                                                       |
| **HeadObject**       | Check if file exists, get size/type.                                               |
| **ListObjectsV2**    | List files by prefix (like folder scan).                                           |
| **DeleteObject(s)**  | Remove one or many files.                                                          |
| **Streaming**        | Efficiently stream S3 files using `pipe()` in Node.js.                             |
| **Frontend Upload**  | Use signed PUT URL to upload directly from browser.                                |
| **Security Tip**     | Never expose S3 credentials on frontend. Always use signed URLs or presigned POST. |



#####  Best Practices in Production
- Use environment variables for sensitive data (.env)
- Always set ContentType when uploading files
- Generate signed URLs for uploads/downloads — don’t expose bucket permissions
- Use HeadObjectCommand before GetObjectCommand to avoid 404s
- Prefix your keys for easy grouping (like uploads/user-uploads/...)
- Use DeleteObjectsCommand for batch deletes (performance boost)
