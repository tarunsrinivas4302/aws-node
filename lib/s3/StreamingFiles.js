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
