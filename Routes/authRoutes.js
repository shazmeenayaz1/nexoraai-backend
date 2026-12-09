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
import upload from "../Config/multer.js";

const router = express.Router();

// Register with optional single image upload ('image' or 'profileImage')
router.post("/register", upload.single("image"), registerUser);

// Verify email with code
router.post("/verify-email", verifyEmail);

// Resend verification code
router.post("/resend-code", resendVerificationCode);

// Login
router.post("/login", loginUser);

// Forgot password
router.post("/forgot-password", forgotPassword);

// Reset password with code
router.post("/reset-password", resetPassword);

// Get current logged-in user profile
router.get("/me", protect, getMe);

// Update user profile (all except email)
router.put("/profile", protect, upload.single("image"), updateProfile);

export default router;

