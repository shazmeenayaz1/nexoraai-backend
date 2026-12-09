import express from "express";
import multer from "multer";
import { wordToPdf, pdfToWord, imageToPdf } from "../Controllers/converterController.js";

const router = express.Router();

// Use memory storage (no disk writes needed - process in RAM)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB max per file
});

// POST /api/converter/word-to-pdf
router.post("/word-to-pdf", upload.single("file"), wordToPdf);

// POST /api/converter/pdf-to-word
router.post("/pdf-to-word", upload.single("file"), pdfToWord);

// POST /api/converter/image-to-pdf (supports multiple images via field 'files' or 'images')
router.post("/image-to-pdf", upload.any(), imageToPdf);

export default router;
