import mongoose from "mongoose";
import { effectiveSubscription, plans } from "./subscription.js";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },
    image: {
      type: String,
      default: "",
    },
    password: {
      type: String,
      required: [true, "Password is required"],
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    sessionVersion: { type: Number, default: 0 },
    verifycode: {
      type: String,
      default: null,
    },
    verifycodeexp: {
      type: Date,
      default: null,
    },
    forgotpasswordcode: {
      type: String,
      default: null,
    },
    forgotpasswordcodeexp: {
      type: Date,
      default: null,
    },
    isgooglelogin: {
      type: Boolean,
      default: false,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    adminStartPage: { type: String, enum: ["/admin", "/admin/users"] },
    subscription: {
      plan: {
        type: String,
        enum: plans,
        default: "Free",
      },
      status: {
        type: String,
        default: "active",
      },
      startDate: {
        type: Date,
        default: Date.now,
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_document, user) {
        for (const field of ["password", "verifycode", "verifycodeexp", "forgotpasswordcode",
          "forgotpasswordcodeexp", "sessionVersion", "__v"]) delete user[field];
        if (user.subscription) user.subscription = effectiveSubscription(user.subscription);
        return user;
      },
    },
  }
);

const User = mongoose.model("User", userSchema);

export default User;
