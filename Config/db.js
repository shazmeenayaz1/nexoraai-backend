import mongoose from "mongoose";
let connecting;

export default async function connectDB() {
    if (mongoose.connection.readyState === 1) return;
    if (!process.env.DATABASE) throw new Error("DATABASE is not configured");

    connecting ??= mongoose.connect(process.env.DATABASE, { serverSelectionTimeoutMS: 8000 })
        .finally(() => { connecting = undefined; });
    await connecting;
}

export async function requireDatabase(req, res, next) {
    try {
        await connectDB();
    } catch (error) {
        console.error("MongoDB connection failed:", error.code || error.name);
        return res.status(503).json({
            success: false,
            message: "Account services are temporarily unavailable. Please try again shortly.",
        });
    }
    next();
}
