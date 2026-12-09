import { trackTool } from "../Middleware/toolUsage.js";
import express from "express";
import multer from "multer";
import { withDirectUpload } from "./transferRoutes.js";
import { wordToPdf, pdfToWord, imageToPdf } from "../Controllers/converterController.js";

const router = express.Router();

// Use memory storage (no disk writes needed - process in RAM)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB max per file
});

// POST /api/converter/word-to-pdf
router.post("/word-to-pdf", trackTool("word-to-pdf"), withDirectUpload(upload.single("file")), wordToPdf);

// POST /api/converter/pdf-to-word
router.post("/pdf-to-word", trackTool("pdf-to-word"), withDirectUpload(upload.single("file")), pdfToWord);

// POST /api/converter/image-to-pdf (supports multiple images via field 'files' or 'images')
router.post("/image-to-pdf", trackTool("image-to-pdf"), withDirectUpload(upload.any()), imageToPdf);

export default router;
