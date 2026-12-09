import express from "express";
import multer from "multer";
import { parseResume, analyzeCareer } from "../Controllers/careerController.js";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB limit
});

// Resume parser route
router.post("/parse-resume", upload.single("resume"), parseResume);

// Full Career and Skill Gap Analysis route (supports optional resume upload + form fields)
router.post("/analyze", upload.single("resume"), analyzeCareer);

export default router;
