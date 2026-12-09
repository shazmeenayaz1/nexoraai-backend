import { trackTool } from "../Middleware/toolUsage.js";
import express from "express";
import { generatePptx } from "../Controllers/presentationController.js";

const router = express.Router();

// POST /api/presentation/generate-pptx
router.post("/generate-pptx", trackTool("ai-presentation"), generatePptx);

export default router;
