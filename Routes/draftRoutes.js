import express from "express";
import mongoose from "mongoose";
import { protect } from "../Middleware/authMiddleware.js";

const schema = new mongoose.Schema({
  _id: String,
  data: { type: String, required: true },
}, { timestamps: true });
const Draft = mongoose.model("ToolDraft", schema);

const isRecord = value => value && typeof value === "object" && !Array.isArray(value);
const strings = value => Array.isArray(value) && value.every(item => typeof item === "string");
const textRecord = (value, fields) => isRecord(value) && fields.every(key => typeof value[key] === "string");

function validDraft(tool, draft) {
  if (!isRecord(draft)) return false;
  if (tool === "cv-maker") {
    return ["modern", "classic", "executive", "creative"].includes(draft.selectedTemplate) &&
      textRecord(draft.personal, ["fullName", "jobTitle", "email", "phone", "location", "linkedin", "website", "summary"]) &&
      Array.isArray(draft.educations) && draft.educations.every(item => textRecord(item, ["degree", "institution", "year", "grade"])) &&
      Array.isArray(draft.experiences) && draft.experiences.every(item =>
        textRecord(item, ["title", "company", "city", "startDate", "endDate", "description"])) &&
      strings(draft.skills) && strings(draft.languages);
  }
  return typeof draft.topic === "string" && ["modern", "corporate", "minimal"].includes(draft.selectedTemplateId) &&
    Number.isInteger(draft.slideCount) && draft.slideCount >= 3 && draft.slideCount <= 20 &&
    Array.isArray(draft.slides) && draft.slides.length === draft.slideCount &&
    draft.slides.every(slide => textRecord(slide, ["type", "title", "badge", "description", "highlight", "subtitle", "author", "footerText"]) &&
      Number.isInteger(slide.num) && strings(slide.bulletPoints));
}

const router = express.Router();
router.use("/:tool", protect, (req, res, next) => {
  if (!["cv-maker", "ai-presentation"].includes(req.params.tool)) {
    return res.status(404).json({ success: false, message: "Draft type not found." });
  }
  req.draftId = `${req.user._id}:${req.params.tool}`;
  return next();
});

router.get("/:tool", async (req, res) => {
  const draft = await Draft.findById(req.draftId).lean();
  return res.json({ success: true, draft: draft ? JSON.parse(draft.data) : null });
});

router.put("/:tool", async (req, res) => {
  const draft = req.body?.draft;
  if (!validDraft(req.params.tool, draft)) {
    return res.status(400).json({ success: false, message: "The draft contains invalid or missing fields." });
  }
  const data = JSON.stringify(draft);
  if (Buffer.byteLength(data) > 1024 * 1024) {
    return res.status(413).json({ success: false, message: "Drafts must be smaller than 1 MB." });
  }
  await Draft.updateOne({ _id: req.draftId }, { $set: { data } }, { upsert: true });
  return res.json({ success: true });
});

router.delete("/:tool", async (req, res) => {
  await Draft.deleteOne({ _id: req.draftId });
  return res.json({ success: true });
});

export default router;
