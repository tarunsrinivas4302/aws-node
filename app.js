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
