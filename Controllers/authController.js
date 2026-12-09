import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../Models/userModel.js";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "../Config/nodemailer.js";

// Helper to generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET || "ai_project_jwt_secret_key_2026_super_secure",
    { expiresIn: "7d" }
  );
};

// Helper to generate 6-digit verification code
const generate6DigitCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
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
    const { name, email, phone, password } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields: name, email, phone, and password",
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
      existingUser.name = name;
      existingUser.phone = phone;
      existingUser.password = hashedPassword;
      if (req.file && req.file.path) {
        existingUser.image = req.file.path;
      }
      existingUser.verifycode = verifycode;
      existingUser.verifycodeexp = verifycodeexp;

      await existingUser.save();

      // Send verification email
      try {
        await sendVerificationEmail(normalizedEmail, name, verifycode);
      } catch (mailErr) {
        console.error("Email send error:", mailErr.message);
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

    let imageUrl = "";
    if (req.file && req.file.path) {
      imageUrl = req.file.path;
    }

    const newUser = await User.create({
      name,
      email: normalizedEmail,
      phone,
      password: hashedPassword,
      image: imageUrl,
      isVerified: false,
      verifycode,
      verifycodeexp,
      isgooglelogin: false,
      role: "user",
    });

    // Send verification email
    try {
      await sendVerificationEmail(normalizedEmail, name, verifycode);
    } catch (mailErr) {
      console.error("Email send error:", mailErr.message);
    }

    return res.status(201).json({
      success: true,
      message: "Registration successful! A verification code has been sent to your email.",
      email: normalizedEmail,
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error during registration",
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
    const { email, verifycode } = req.body;

    if (!email || !verifycode) {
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

    if (!user.verifycode || user.verifycode !== verifycode.toString().trim()) {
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

    // Code is valid - mark verified
    user.isVerified = true;
    user.verifycode = null;
    user.verifycodeexp = null;
    await user.save();

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Email verified successfully! You can now login.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        image: user.image,
        role: user.role,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.error("Verify email error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error during email verification",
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
    const { email } = req.body;

    if (!email) {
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

    user.verifycode = verifycode;
    user.verifycodeexp = verifycodeexp;
    await user.save();

    await sendVerificationEmail(normalizedEmail, user.name, verifycode);

    return res.status(200).json({
      success: true,
      message: "New verification code has been sent to your email.",
    });
  } catch (error) {
    console.error("Resend code error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while resending verification code",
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
    const { email, password } = req.body;

    // Email and password required
    if (!email || !password) {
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

    // Only verify user can login!
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        isVerified: false,
        email: user.email,
        message: "Your account is not verified. Please verify your email before logging in.",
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
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error during login",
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
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email address is required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No user found with this email address",
      });
    }

    // Only verified user can forgot password through email!
    if (!user.isVerified) {
      return res.status(400).json({
        success: false,
        isVerified: false,
        message: "Only verified users can reset password. Please verify your account first.",
      });
    }

    // Generate 6-digit forgot password code
    const resetCode = generate6DigitCode();
    const resetCodeExp = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    user.forgotpasswordcode = resetCode;
    user.forgotpasswordcodeexp = resetCodeExp;
    await user.save();

    // Send email with reset code
    await sendPasswordResetEmail(user.email, user.name, resetCode);

    return res.status(200).json({
      success: true,
      message: "Password reset code has been sent to your email address.",
      email: normalizedEmail,
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error during forgot password request",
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
    const { email, forgotpasswordcode, password } = req.body;

    if (!email || !forgotpasswordcode || !password) {
      return res.status(400).json({
        success: false,
        message: "Email, reset code, and new password are required",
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

    // Reset password code needed for new password
    if (
      !user.forgotpasswordcode ||
      user.forgotpasswordcode !== forgotpasswordcode.toString().trim()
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
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    // Clear reset code fields
    user.forgotpasswordcode = null;
    user.forgotpasswordcodeexp = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. You can now login with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error during password reset",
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
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.status(200).json({
      success: true,
      user,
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

    const { name, phone, currentPassword, newPassword, password } = req.body;
    const requestedNewPassword = newPassword || password;

    // Email is NOT updated (protected)
    if (name && name.trim()) user.name = name.trim();
    if (phone && phone.trim()) user.phone = phone.trim();

    // If new profile picture was uploaded to Cloudinary
    if (req.file && req.file.path) {
      user.image = req.file.path;
    }

    // If password update requested - must verify current password!
    if (requestedNewPassword && requestedNewPassword.trim()) {
      if (!currentPassword) {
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

      if (requestedNewPassword.trim().length < 6) {
        return res.status(400).json({
          success: false,
          message: "New password must be at least 6 characters long.",
        });
      }

      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(requestedNewPassword.trim(), salt);
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully!",

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        image: user.image,
        role: user.role,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while updating profile",
    });
  }
};

