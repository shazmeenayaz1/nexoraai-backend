import { createHash } from "node:crypto";
import mongoose from "mongoose";
import connectDB from "../Config/db.js";

const localBuckets = new Map();
let indexPromise;

export async function takeBudget(req, scope, cost, limit, windowMs, subject) {
    const address = process.env.VERCEL === "1"
        ? req.get("x-vercel-forwarded-for")?.split(",")[0].trim() || req.ip
        : req.ip;
    const now = Date.now();
    const start = Math.floor(now / windowMs) * windowMs;
    const expiresAt = new Date(start + windowMs);
    const id = createHash("sha256").update(JSON.stringify([scope, subject ?? address, start])).digest("hex");

    if (process.env.VERCEL !== "1" && process.env.NODE_ENV !== "production") {
        for (const [key, bucket] of localBuckets) {
            if (bucket.expiresAt <= now) localBuckets.delete(key);
        }
        const used = (localBuckets.get(id)?.used || 0) + cost;
        if (used > limit) return false;
        localBuckets.set(id, { used, expiresAt });
        return true;
    }

    await connectDB();
    const collection = mongoose.connection.db.collection("requestBudgets");
    indexPromise ??= collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
        .catch((error) => { indexPromise = undefined; throw error; });
    await indexPromise;
    const filter = { _id: id, used: { $lte: limit - cost } };
    const update = { $inc: { used: cost }, $setOnInsert: { expiresAt } };
    try {
        const result = await collection.findOneAndUpdate(
            filter,
            update,
            { upsert: true, returnDocument: "after" },
        );
        return Boolean(result);
    } catch (error) {
        if (error.code !== 11000) throw error;
        // Another invocation may have inserted the first entry for this window.
        const result = await collection.updateOne(filter, update);
        return result.modifiedCount === 1;
    }
}
