import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../Models/userModel.js";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const previousEmail = process.env.PREVIOUS_ADMIN_EMAIL?.trim().toLowerCase();

if (!process.env.DATABASE) {
  throw new Error("DATABASE must be configured before creating the admin account.");
}

if (!email || !password || password.length < 8) {
  throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters.");
}

try {
  await mongoose.connect(process.env.DATABASE);
  const hashedPassword = await bcrypt.hash(password, 10);
  if (previousEmail && previousEmail !== email) {
    await User.updateOne(
      { email: previousEmail, role: "admin" },
      { $set: { role: "user" } }
    );
  }

  const setFields = {
    email,
    password: hashedPassword,
    isVerified: true,
    verifycode: null,
    verifycodeexp: null,
    role: "admin",
  };
  const insertFields = {
    name: "Shazmeen",
    phone: "Not provided",
    isgooglelogin: false,
  };
  if (process.env.ADMIN_NAME?.trim()) {
    setFields.name = process.env.ADMIN_NAME.trim();
    delete insertFields.name;
  }
  if (process.env.ADMIN_PHONE?.trim()) {
    setFields.phone = process.env.ADMIN_PHONE.trim();
    delete insertFields.phone;
  }

  await User.findOneAndUpdate(
    { email },
    {
      $set: setFields,
      $setOnInsert: insertFields,
    },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }
  );
  console.log(`Admin account ready for ${email}.`);
} finally {
  await mongoose.disconnect();
}
