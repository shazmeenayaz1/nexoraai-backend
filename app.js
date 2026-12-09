import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./Routes/authRoutes.js";
import converterRoutes from "./Routes/converterRoutes.js";
import presentationRoutes from "./Routes/presentationRoutes.js";
import translatorRoutes from "./Routes/translatorRoutes.js";
import careerRoutes from "./Routes/careerRoutes.js";
import subscriptionRoutes from "./Routes/subscriptionRoutes.js";
import workspaceRoutes from "./Routes/workspaceRoutes.js";
import adminRoutes from "./Routes/adminRoutes.js";
import geminiRoutes from "./Routes/geminiRoutes.js";
import transferRoutes, { restoreTransfer } from "./Routes/transferRoutes.js";
import { protect } from "./Middleware/authMiddleware.js";
import { recordUsage } from "./Middleware/toolUsage.js";
import draftRoutes from "./Routes/draftRoutes.js";

const app = express();

// Middlewares
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Nexora-Transfer"],
  })
);
app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true, limit: "8mb" }));
app.use("/api/transfers", transferRoutes);
app.use(restoreTransfer);

// Root route
app.get("/", (req, res) => {
  res.json({ message: "Nexora AI API is running..." });
});
app.get("/favicon.ico", (req, res) => res.sendStatus(204));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/converter", converterRoutes);
app.use("/api/presentation", presentationRoutes);
app.use("/api/translator", translatorRoutes);
app.use("/api/career", careerRoutes);
app.use("/api/subscription", subscriptionRoutes);
app.use("/api/workspace", workspaceRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/gemini", geminiRoutes);
app.use("/api/drafts", draftRoutes);
app.post("/api/usage", protect, async (req, res) => {
  const { tool } = req.body || {};
  if (!["cv-maker", "cam-scanner"].includes(tool)) {
    return res.status(400).json({ success: false, message: "Unknown browser tool." });
  }
  await recordUsage(req.user._id, tool);
  return res.sendStatus(204);
});

app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));

// Error Handling Middleware
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const reportedStatus = err.status || err.statusCode || err.http_code;
  const statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : err.name === "MulterError" ? 400
    : Number.isInteger(reportedStatus) && reportedStatus >= 400 && reportedStatus <= 599 ? reportedStatus : 500;
  if (statusCode >= 500) console.error("Request failed:", err.code || err.name);
  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "An unexpected error occurred"
      : err.type === "entity.parse.failed" ? "Invalid request body."
      : err.message || "Invalid request.",
  });
});

export default app;
