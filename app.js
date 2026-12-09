import express from "express";
import cors from "cors";
import connectDB from "./Config/db.js";
import authRoutes from "./Routes/authRoutes.js";
import converterRoutes from "./Routes/converterRoutes.js";
import presentationRoutes from "./Routes/presentationRoutes.js";
import translatorRoutes from "./Routes/translatorRoutes.js";
import careerRoutes from "./Routes/careerRoutes.js";
import subscriptionRoutes from "./Routes/subscriptionRoutes.js";
import workspaceRoutes from "./Routes/workspaceRoutes.js";
import adminRoutes from "./Routes/adminRoutes.js";

// Connect to MongoDB
connectDB();

const app = express();

// Middlewares
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true, limit: "8mb" }));

// Root route
app.get("/", (req, res) => {
  res.json({ message: "Nexora AI API is running..." });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/converter", converterRoutes);
app.use("/api/presentation", presentationRoutes);
app.use("/api/translator", translatorRoutes);
app.use("/api/career", careerRoutes);
app.use("/api/subscription", subscriptionRoutes);
app.use("/api/workspace", workspaceRoutes);
app.use("/api/admin", adminRoutes);

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error("Global Error Handler:", err);
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    success: false,
    message: err.message || "An unexpected error occurred",
  });
});

export default app;
