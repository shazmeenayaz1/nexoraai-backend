import express from "express";
import {
  getWorkspace,
  getWorkspaceSummary,
  saveAiChat,
  saveAiFiles,
} from "../Controllers/workspaceController.js";
import { protect } from "../Middleware/authMiddleware.js";

const router = express.Router();

router.get("/summary", protect, getWorkspaceSummary);
router.get("/", protect, getWorkspace);
router.put("/ai-chat", protect, saveAiChat);
router.put("/ai-files", protect, saveAiFiles);

export default router;
