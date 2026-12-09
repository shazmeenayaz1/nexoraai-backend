import bcrypt from "bcryptjs";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import User from "../Models/userModel.js";
import { effectiveSubscription } from "../Models/subscription.js";
import { storeProfileImage } from "../Config/multer.js";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "../Config/nodemailer.js";

// Helper to generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role, version: user.sessionVersion ?? 0 },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// Helper to generate 6-digit verification code
const generate6DigitCode = () => String(randomInt(100000, 1000000));
const hasText = (value, max = 256) =>
  typeof value === "string" && value.length <= max && Boolean(value.trim());
const validEmail = (value) => hasText(value, 254) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const validPassword = (value) => hasText(value, 72) && value.trim().length >= 6 && Buffer.byteLength(value) <= 72;
const validCode = (value) => (typeof value === "string" || Number.isInteger(value)) && /^\d{6}$/.test(String(value).trim());
const digestCode = (purpose, email, code) => createHmac("sha256", process.env.JWT_SECRET)
  .update(JSON.stringify(["one-time-code", purpose, email, code])).digest("hex");
const matchesCode = (stored, purpose, email, code) => {
  if (typeof stored !== "string" || !/^(?:\d{6}|[a-f0-9]{64})$/.test(stored)) return false;
  const candidate = String(code).trim();
  // Accept codes issued before hashing until their existing expiry.
  const expected = stored.length === 6 ? candidate : digestCode(purpose, email, candidate);
  return stored.length === expected.length && timingSafeEqual(Buffer.from(stored), Buffer.from(expected));
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 * @rule    if user not verify it can register again else verify not registered again
 *          when user registered send email for verification
 */
export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body || {};

    if (!hasText(name, 120) || !validEmail(email) || !hasText(phone, 50) || !validPassword(password)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid name, email, phone and password of at least 6 characters and at most 72 bytes.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check if user already exists
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      // If user is already verified, do not allow re-registration
      if (existingUser.isVerified) {
        return res.status(400).json({
          success: false,
          message: "User is already registered and verified. Please sign in.",
        });
      }

      // If user is NOT verified, they can register again!
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const verifycode = generate6DigitCode();
      const verifycodeexp = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes expiry

      // Update unverified user record
      const image = await storeProfileImage(req.file);
      const update = await User.updateOne({ _id: existingUser._id, isVerified: false }, {
        $set: { name, phone, password: hashedPassword, verifycode: digestCode("verify", normalizedEmail, verifycode),
          verifycodeexp, ...(image ? { image } : {}) },
      });
      if (!update.matchedCount) {
        return res.status(409).json({ success: false, message: "Account status changed. Please sign in." });
      }

      // Send verification email
      try {
        await sendVerificationEmail(normalizedEmail, name, verifycode);
      } catch (mailErr) {
        console.error("Email send error:", mailErr.code || mailErr.name);
        return res.status(502).json({ success: false, message: "Verification email could not be sent. Please try again." });
      }

      return res.status(200).json({
        success: true,
        message: "Verification code sent to your email. Please verify your account.",
        email: normalizedEmail,
      });
    }

    // New user registration
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const verifycode = generate6DigitCode();
    const verifycodeexp = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    const imageUrl = await storeProfileImage(req.file) || "";

    await User.create({
      name,
      email: normalizedEmail,
      phone,
      password: hashedPassword,
      image: imageUrl,
      isVerified: false,
      verifycode: digestCode("verify", normalizedEmail, verifycode),
      verifycodeexp,
      isgooglelogin: false,
      role: "user",
    });

    // Send verification email
    try {
      await sendVerificationEmail(normalizedEmail, name, verifycode);
    } catch (mailErr) {
      console.error("Email send error:", mailErr.code || mailErr.name);
      return res.status(502).json({ success: false, message: "Verification email could not be sent. Please try again." });
    }

    return res.status(201).json({
      success: true,
      message: "Registration successful! A verification code has been sent to your email.",
      email: normalizedEmail,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "An account already exists. Try signing in or requesting a verification code." });
    }
    console.error("Register error:", error.code || error.name);
    return res.status(500).json({
      success: false,
      message: "Server error during registration",
    });
  }
};

/**
 * @desc    Verify email with 6-digit code
 * @route   POST /api/auth/verify-email
 * @access  Public
 */
export const verifyEmail = async (req, res) => {
  try {
    const { email, verifycode } = req.body || {};

    if (!validEmail(email) || !validCode(verifycode)) {
      return res.status(400).json({
        success: false,
        message: "Email and verification code are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: "User is already verified. You can login directly.",
      });
    }

    if (!matchesCode(user.verifycode, "verify", normalizedEmail, verifycode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification code",
      });
    }

    if (new Date() > new Date(user.verifycodeexp)) {
      return res.status(400).json({
        success: false,
        message: "Verification code has expired. Please request a new code.",
      });
    }

    const verified = await User.findOneAndUpdate({
      _id: user._id, isVerified: false, verifycode: user.verifycode, verifycodeexp: { $gt: new Date() },
    }, { $set: { isVerified: true, verifycode: null, verifycodeexp: null } }, { returnDocument: "after" });
    if (!verified) return res.status(409).json({ success: false, message: "Verification code changed or was already used." });

    const token = generateToken(verified);

    return res.status(200).json({
      success: true,
      message: "Email verified successfully! You can now login.",
      token,
      user: {
        id: verified._id,
        name: verified.name,
        email: verified.email,
        phone: verified.phone,
        image: verified.image,
        role: verified.role,
        isVerified: verified.isVerified,
        subscription: effectiveSubscription(verified.subscription),
      },
    });
  } catch (error) {
    console.error("Verify email error:", error.code || error.name);
    return res.status(500).json({
      success: false,
      message: "Server error during email verification",
    });
  }
};

/**
 * @desc    Resend verification code
 * @route   POST /api/auth/resend-code
 * @access  Public
 */
export const resendVerificationCode = async (req, res) => {
  try {
    const { email } = req.body || {};

    if (!validEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: "Account is already verified. Please sign in.",
      });
    }

    const verifycode = generate6DigitCode();
    const verifycodeexp = new Date(Date.now() + 15 * 60 * 1000);

    const updated = await User.updateOne({ _id: user._id, isVerified: false }, {
      $set: { verifycode: digestCode("verify", normalizedEmail, verifycode), verifycodeexp },
    });
    if (!updated.matchedCount) return res.status(409).json({ success: false, message: "Account status changed. Please sign in." });

    await sendVerificationEmail(normalizedEmail, user.name, verifycode);

    return res.status(200).json({
      success: true,
      message: "New verification code has been sent to your email.",
    });
  } catch (error) {
    console.error("Resend code error:", error.code || error.name);
    return res.status(500).json({
      success: false,
      message: "Server error while resending verification code",
    });
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 * @rule    only verify user can login email and password required
 */
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    // Email and password required
    if (!validEmail(email) || !hasText(password, 4096)) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Password verification
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid email or password",
      });
    }
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        isVerified: false,
        email: user.email,
        message: "Your account is not verified. Please verify your email before logging in.",
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        image: user.image,
        role: user.role,
        adminStartPage: user.role === "admin" ? user.adminStartPage : undefined,
        isVerified: user.isVerified,
        subscription: effectiveSubscription(user.subscription),
      },
    });
  } catch (error) {
    console.error("Login error:", error.code || error.name);
    return res.status(500).json({
      success: false,
      message: "Server error during login",
    });
  }
};

/**
 * @desc    Forgot password - send reset code
 * @route   POST /api/auth/forgot-password
 * @access  Public
 * @rule    only verify user can forgotpassword through email
 */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body || {};

    if (!validEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Email address is required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    const acknowledgement = {
      success: true,
      message: "If a verified account exists, a reset code will be sent.",
      email: normalizedEmail,
    };
    if (!user?.isVerified) {
      return res.json(acknowledgement);
    }

    // Generate 6-digit forgot password code
    const resetCode = generate6DigitCode();
    const resetCodeExp = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    user.forgotpasswordcode = digestCode("reset", normalizedEmail, resetCode);
    user.forgotpasswordcodeexp = resetCodeExp;
    await user.save();

    // Send email with reset code
    await sendPasswordResetEmail(user.email, user.name, resetCode);

    return res.json(acknowledgement);
  } catch (error) {
    console.error("Forgot password error:", error.code || error.name);
    return res.status(500).json({
      success: false,
      message: "Server error during forgot password request",
    });
  }
};

/**
 * @desc    Reset password with reset code
 * @route   POST /api/auth/reset-password
 * @access  Public
 * @rule    reset password code needed for new password
 */
export const resetPassword = async (req, res) => {
  try {
    const { email, forgotpasswordcode, password } = req.body || {};

    if (!validEmail(email) || !validCode(forgotpasswordcode) || !validPassword(password)) {
      return res.status(400).json({
        success: false,
        message: "Email, reset code, and new password are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user?.isVerified) {
      return res.status(400).json({
        success: false,
        message: "Invalid password reset code",
      });
    }

    // Reset password code needed for new password
    if (
      !matchesCode(user.forgotpasswordcode, "reset", normalizedEmail, forgotpasswordcode)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid password reset code",
      });
    }

    if (new Date() > new Date(user.forgotpasswordcodeexp)) {
      return res.status(400).json({
        success: false,
        message: "Password reset code has expired. Please request a new code.",
      });
    }

    // Hash new password
    const hashed = await bcrypt.hash(password, 10);
    const result = await User.updateOne({
      _id: user._id, isVerified: true, forgotpasswordcode: user.forgotpasswordcode,
      forgotpasswordcodeexp: { $gt: new Date() },
    }, {
      $set: { password: hashed, forgotpasswordcode: null, forgotpasswordcodeexp: null },
      $inc: { sessionVersion: 1 },
    });
    if (!result.matchedCount) return res.status(409).json({ success: false, message: "Reset code changed or was already used." });

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. You can now login with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error.code || error.name);
    return res.status(500).json({
      success: false,
      message: "Server error during password reset",
    });
  }
};

/**
 * @desc    Get currently logged in user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error fetching user profile",
    });
  }
};

/**
 * @desc    Update user profile (everything except email)
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const { name, phone, currentPassword, newPassword, password } = req.body || {};
    const requestedNewPassword = newPassword || password;
    if ((name !== undefined && typeof name !== "string") || (phone !== undefined && typeof phone !== "string") ||
        name?.length > 120 || phone?.length > 50 ||
        (requestedNewPassword !== undefined && !validPassword(requestedNewPassword))) {
      return res.status(400).json({ success: false, message: "Invalid profile fields or new password." });
    }

    const changes = {};
    if (name?.trim()) changes.name = name.trim();
    if (phone?.trim()) changes.phone = phone.trim();

    // If password update requested - must verify current password!
    if (requestedNewPassword) {
      if (!hasText(currentPassword, 4096)) {
        return res.status(400).json({
          success: false,
          message: "Please enter your current password to set a new password.",
        });
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: "Current password is incorrect. Please enter your valid current password.",
        });
      }

      changes.password = await bcrypt.hash(requestedNewPassword.trim(), 10);
      changes.forgotpasswordcode = null;
      changes.forgotpasswordcodeexp = null;
    }

    const image = await storeProfileImage(req.file);
    if (image) changes.image = image;
    const updated = Object.keys(changes).length ? await User.findOneAndUpdate(
      { _id: user._id, ...(changes.password ? { password: user.password } : {}) },
      { $set: changes, ...(changes.password ? { $inc: { sessionVersion: 1 } } : {}) },
      { returnDocument: "after" },
    ) : user;
    if (!updated) return res.status(409).json({ success: false, message: "Account changed. Please try again." });

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully!",
      ...(changes.password ? { token: generateToken(updated) } : {}),

      user: {
        id: updated._id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        image: updated.image,
        role: updated.role,
        isVerified: updated.isVerified,
        subscription: effectiveSubscription(updated.subscription),
      },
    });
  } catch (error) {
    console.error("Update profile error:", error.code || error.name);
    return res.status(500).json({
      success: false,
      message: "Server error while updating profile",
    });
  }
};

