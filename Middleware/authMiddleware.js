import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../Models/userModel.js";
import { requireDatabase } from "../Config/db.js";

export const protect = async (req, res, next) => {
  let token;

  if (
    /^Bearer \S+$/i.test(req.headers.authorization || "")
  ) {
    if (!process.env.JWT_SECRET) {
      return res.status(503).json({
        success: false,
        message: "Authentication is temporarily unavailable.",
      });
    }
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET,
        { algorithms: ["HS256"] }
      );
      if (!mongoose.isObjectIdOrHexString(decoded?.id)) throw new Error("Invalid token subject");

      return requireDatabase(req, res, async () => {
        try {
          const user = await User.findById(decoded.id).select("-password");
          if (!user?.isVerified || (decoded.version ?? 0) !== (user.sessionVersion ?? 0)) {
            return res.status(401).json({ success: false, message: "Your session is no longer valid. Please log in." });
          }
          req.user = user;
          return next();
        } catch (error) {
          return next(error);
        }
      });
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, token failed or expired",
      });
    }
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Not authorized, no token provided",
    });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role (${req.user?.role}) is not authorized to access this resource`,
      });
    }
    next();
  };
};
