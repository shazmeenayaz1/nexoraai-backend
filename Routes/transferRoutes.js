import express from "express";
import mongoose from "mongoose";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import connectDB from "../Config/db.js";
import { takeBudget } from "../Middleware/rateBudget.js";

const MIB = 1024 * 1024;
const CHUNK_SIZE = MIB;
const TTL = 30 * 60 * 1000;
const TOKEN = /^[a-f0-9]{64}$/;
const rules = new Map([
    ["POST /api/converter/word-to-pdf", { field: "file", fileSize: 25 * MIB }],
    ["POST /api/converter/pdf-to-word", { field: "file", fileSize: 25 * MIB }],
    ["POST /api/converter/image-to-pdf", { multiple: true, fileSize: 25 * MIB, maxSize: 100 * MIB }],
    ["POST /api/career/parse-resume", { field: "resume", fileSize: 15 * MIB }],
    ["POST /api/career/analyze", { field: "resume", fileSize: 15 * MIB, json: true }],
    ["POST /api/auth/register", { field: "image", fileSize: 5 * MIB }],
    ["PUT /api/auth/profile", { field: "image", fileSize: 5 * MIB }],
    ["PUT /api/workspace/ai-chat", { json: true, maxSize: 8 * MIB }],
    ["PUT /api/workspace/ai-files", { json: true, maxSize: 8 * MIB }],
    ["POST /api/presentation/generate-pptx", { json: true, maxSize: 8 * MIB }],
]);

const hash = (value) => createHash("sha256").update(value).digest();
const identity = (token) => hash(`upload-id:${token}`).toString("hex");
const secret = (token) => hash(`upload-key:${token}`);
const fail = (res, status, message) => res.status(status).json({ success: false, message });
let indexPromise;

async function transferStore() {
    await connectDB();
    const collection = mongoose.connection.db.collection("temporaryUploadParts");
    indexPromise ??= Promise.all([
        collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        collection.createIndex({ transfer: 1, index: 1 }),
    ]).catch((error) => { indexPromise = undefined; throw error; });
    await indexPromise;
    return collection;
}

const router = express.Router();
router.post("/", async (req, res) => {
    const { method, path, contentType, size } = req.body || {};
    const destination = `${method} ${path}`;
    const rule = rules.get(destination);
    const json = typeof contentType === "string" && /^application\/json(?:;\s*charset=utf-8)?$/i.test(contentType);
    const multipart = typeof contentType === "string" &&
        /^multipart\/form-data; boundary=[a-zA-Z0-9'()+_,./:=?-]{1,100}$/.test(contentType);
    const validType = (rule?.json && json) || (rule?.fileSize && multipart);
    if (!rule || !validType || !Number.isSafeInteger(size) || size < 1) {
        return fail(res, 400, "Invalid upload description.");
    }
    if (size > (json ? 8 * MIB : rule.maxSize || rule.fileSize + MIB)) {
        return fail(res, 413, "This upload exceeds the tool’s size limit.");
    }
    if (!await takeBudget(req, "transfers", Math.ceil(size / MIB), 200, TTL)) {
        return fail(res, 429, "Upload limit reached. Try again later.");
    }
    const collection = await transferStore();
    const token = randomBytes(32).toString("hex");
    await collection.insertOne({
        _id: identity(token), destination, contentType, json, size, expiresAt: new Date(Date.now() + TTL),
    });
    res.set("Cache-Control", "no-store").status(201).json({ token, chunkSize: CHUNK_SIZE });
});

router.put("/:index", express.raw({ type: "application/octet-stream", limit: CHUNK_SIZE }), async (req, res) => {
    const token = req.get("X-Nexora-Transfer") || "";
    const index = Number(req.params.index);
    if (!TOKEN.test(token) || !/^\d+$/.test(req.params.index) || !Number.isSafeInteger(index) || !Buffer.isBuffer(req.body)) {
        return fail(res, 400, "Invalid upload chunk.");
    }
    const transfer = identity(token);
    const collection = await transferStore();
    const manifest = await collection.findOne({ _id: transfer, expiresAt: { $gt: new Date() } });
    if (!manifest) return fail(res, 404, "Upload expired or was already used.");
    const expected = Math.min(CHUNK_SIZE, manifest.size - index * CHUNK_SIZE);
    if (expected <= 0 || req.body.length !== expected) return fail(res, 400, "Incorrect upload chunk length.");

    const nonce = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", secret(token), nonce);
    cipher.setAAD(Buffer.from(String(index)));
    const bytes = Buffer.concat([cipher.update(req.body), cipher.final()]);
    await collection.replaceOne({ _id: `${transfer}:${index}` }, {
        transfer, index, nonce, bytes, tag: cipher.getAuthTag(), expiresAt: manifest.expiresAt,
    }, { upsert: true });
    return res.sendStatus(204);
});

router.delete("/", async (req, res) => {
    const token = req.get("X-Nexora-Transfer") || "";
    if (!TOKEN.test(token)) return fail(res, 400, "Invalid upload.");
    const id = identity(token);
    const collection = await transferStore();
    await collection.deleteOne({ _id: id });
    await collection.deleteMany({ transfer: id });
    res.sendStatus(204);
});

export async function restoreTransfer(req, res, next) {
    const token = req.get("X-Nexora-Transfer");
    if (!token) return next();
    const destination = `${req.method} ${req.path}`;
    const rule = rules.get(destination);
    if (!rule || !TOKEN.test(token)) return fail(res, 400, "Invalid upload.");

    const collection = await transferStore();
    const id = identity(token);
    const query = { _id: id, destination, expiresAt: { $gt: new Date() } };
    const manifest = await collection.findOne(query);
    if (!manifest) return fail(res, 404, "Upload expired or was already used.");
    const chunks = await collection.find({ transfer: id }).sort({ index: 1 }).toArray();
    if (chunks.length !== Math.ceil(manifest.size / CHUNK_SIZE)) {
        return fail(res, 409, "Upload is incomplete.");
    }

    if (!await collection.findOneAndDelete(query)) return fail(res, 409, "Upload is already being used.");
    try {
        const bytes = Buffer.concat(chunks.map((chunk, index) => {
            const decipher = createDecipheriv("aes-256-gcm", secret(token), chunk.nonce.buffer);
            decipher.setAAD(Buffer.from(String(index)));
            decipher.setAuthTag(chunk.tag.buffer);
            return Buffer.concat([decipher.update(chunk.bytes.buffer), decipher.final()]);
        }));
        if (bytes.length !== manifest.size) return fail(res, 400, "Upload size does not match.");

        if (manifest.json) {
            req.body = JSON.parse(bytes.toString("utf8"));
            if (!req.body || typeof req.body !== "object") return fail(res, 400, "Invalid JSON upload.");
        } else {
            const form = await new Response(bytes, {
                headers: { "Content-Type": manifest.contentType },
            }).formData();
            const fields = Object.create(null);
            const files = [];
            for (const [fieldname, value] of form) {
                if (typeof value === "string") {
                    fields[fieldname] = value;
                    continue;
                }
                if (!rule.multiple && (fieldname !== rule.field || files.length)) {
                    return fail(res, 400, "Unexpected uploaded file.");
                }
                if (value.size > rule.fileSize) return fail(res, 413, "A file exceeds the tool’s size limit.");
                files.push({
                    fieldname, originalname: value.name, mimetype: value.type,
                    size: value.size, buffer: Buffer.from(await value.arrayBuffer()),
                });
            }
            req.body = fields;
            if (rule.multiple) req.files = files;
            else req.file = files[0];
        }
    } catch {
        return fail(res, 400, "Could not read the uploaded data.");
    } finally {
        await collection.deleteMany({ transfer: id }).catch(() => {});
    }
    req.restoredTransfer = true;
    next();
}

export function withDirectUpload(middleware) {
    return (req, res, next) => req.restoredTransfer ? next() : middleware(req, res, next);
}

export default router;
