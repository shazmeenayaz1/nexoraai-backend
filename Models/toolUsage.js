import mongoose from "mongoose";

export const tools = {
  "ai-chat": "AI Chat",
  "ai-files": "AI Files",
  "ai-voice": "AI Voice",
  "ai-presentation": "AI Presentation",
  "ai-translator": "AI Translator",
  "career-analyzer": "AI Career Analyzer",
  "word-to-pdf": "Word to PDF",
  "pdf-to-word": "PDF to Word",
  "image-to-pdf": "Image to PDF",
  "cv-maker": "CV Maker",
  "cam-scanner": "Camera Scanner",
  gemini: "Other Gemini requests",
};

const schema = new mongoose.Schema({
  _id: String,
  user: { type: mongoose.Schema.Types.ObjectId, required: true },
  tool: { type: String, required: true },
  day: { type: String, required: true },
  requests: { type: Number, required: true },
}, { versionKey: false });

export default mongoose.model("ToolUsage", schema);
