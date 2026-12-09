import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const transporter = nodemailer.createTransport({
  service: "gmail",
  connectionTimeout: 8000,
  greetingTimeout: 8000,
  socketTimeout: 15000,
  auth: {
    user: process.env.Gmailuser,
    pass: process.env.Gmailpassword ? process.env.Gmailpassword.trim() : "",
  },
});


/**
 * Send Email Verification Code
 */
const escapedName = (name) => String(name || "User").replace(/[&<>"']/g, (character) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

export const sendVerificationEmail = async (toEmail, name, verifyCode) => {
  const mailOptions = {
    from: `"Nexora AI Support" <${process.env.Gmailuser}>`,
    to: toEmail,
    subject: "Verify Your Nexora AI Account",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 25px; border-radius: 12px; background: #0f1026; color: #ffffff; border: 1px solid #2d2f5a;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h2 style="color: #6C63FF; margin-bottom: 5px;">Nexora AI</h2>
          <p style="color: #94a3b8; font-size: 14px;">Email Verification Code</p>
        </div>
        <p style="font-size: 15px; color: #e2e8f0;">Hello <strong>${escapedName(name)}</strong>,</p>
        <p style="font-size: 14px; color: #cbd5e1; line-height: 1.6;">
          Thank you for signing up. Please use the verification code below to verify your account. This code is valid for <strong>15 minutes</strong>.
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 6px; padding: 12px 28px; background: rgba(108, 99, 255, 0.2); color: #a78bfa; border: 1px dashed #6C63FF; border-radius: 8px;">
            ${verifyCode}
          </span>
        </div>
        <p style="font-size: 12px; color: #64748b; text-align: center;">
          If you did not request this verification, please ignore this email.
        </p>
      </div>
    `,
  };

  return await transporter.sendMail(mailOptions);
};

/**
 * Send Password Reset Code
 */
export const sendPasswordResetEmail = async (toEmail, name, resetCode) => {
  const mailOptions = {
    from: `"Nexora AI Support" <${process.env.Gmailuser}>`,
    to: toEmail,
    subject: "Password Reset Code - Nexora AI",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 25px; border-radius: 12px; background: #0f1026; color: #ffffff; border: 1px solid #2d2f5a;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h2 style="color: #3ECFCF; margin-bottom: 5px;">Nexora AI</h2>
          <p style="color: #94a3b8; font-size: 14px;">Reset Your Password</p>
        </div>
        <p style="font-size: 15px; color: #e2e8f0;">Hello <strong>${escapedName(name)}</strong>,</p>
        <p style="font-size: 14px; color: #cbd5e1; line-height: 1.6;">
          We received a request to reset your password. Use the 6-digit code below to set a new password. This code will expire in <strong>15 minutes</strong>.
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 6px; padding: 12px 28px; background: rgba(62, 207, 207, 0.2); color: #3ECFCF; border: 1px dashed #3ECFCF; border-radius: 8px;">
            ${resetCode}
          </span>
        </div>
        <p style="font-size: 12px; color: #64748b; text-align: center;">
          If you did not make this request, you can safely ignore this email. Your password will remain unchanged.
        </p>
      </div>
    `,
  };

  return await transporter.sendMail(mailOptions);
};

export default transporter;
