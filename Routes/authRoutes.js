import express from "express";
import {
  registerUser,
  verifyEmail,
  resendVerificationCode,
  loginUser,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
} from "../Controllers/authController.js";
import { protect } from "../Middleware/authMiddleware.js";
import { parseProfileImage } from "../Config/multer.js";
import { requireDatabase } from "../Config/db.js";
import { takeBudget } from "../Middleware/rateBudget.js";

const router = express.Router();
const AUTH_WINDOW = 15 * 60 * 1000;

function limitAuth(scope, ipLimit, emailLimit) {
  return async (req, res, next) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    try {
      const ipAllowed = await takeBudget(req, `auth:${scope}:ip`, 1, ipLimit, AUTH_WINDOW);
      const emailAllowed = !email || email.length > 254 || (ipAllowed &&
        await takeBudget(req, `auth:${scope}:email`, 1, emailLimit, AUTH_WINDOW, email));
      if (!ipAllowed || !emailAllowed) {
        return res.status(429).json({ success: false, message: "Too many attempts. Please try again later." });
      }
    } catch (error) {
      console.error("Authentication rate limit unavailable:", error.code || error.name);
      return res.status(503).json({ success: false, message: "Authentication is temporarily unavailable." });
    }
    next();
  };
}

function requireSigningKey(req, res, next) {
  if (!process.env.JWT_SECRET) {
    return res.status(503).json({ success: false, message: "Authentication is temporarily unavailable." });
  }
  next();
}

// Register with optional single image upload ('image' or 'profileImage')
router.post("/register", requireSigningKey, requireDatabase, parseProfileImage, limitAuth("registration", 30, 6), registerUser);

// Verify email with code
router.post("/verify-email", requireSigningKey, requireDatabase, limitAuth("verification", 60, 10), verifyEmail);

// Resend verification code
router.post("/resend-code", requireSigningKey, requireDatabase, limitAuth("registration", 30, 6), resendVerificationCode);

// Login
router.post("/login", requireSigningKey, requireDatabase, limitAuth("login", 75, 25), loginUser);

// Forgot password
router.post("/forgot-password", requireSigningKey, requireDatabase, limitAuth("send-reset", 30, 6), forgotPassword);

// Reset password with code
router.post("/reset-password", requireSigningKey, requireDatabase, limitAuth("reset", 60, 10), resetPassword);

// Get current logged-in user profile
router.get("/me", protect, getMe);

// Update user profile (all except email)
router.put("/profile", protect, parseProfileImage, limitAuth("profile", 60, 20), updateProfile);

export default router;

