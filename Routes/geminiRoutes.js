import { trackTool } from "../Middleware/toolUsage.js";
import express from "express";
import { once } from "node:events";
import { takeBudget } from "../Middleware/rateBudget.js";
import { sendDownload } from "../Config/sendPayload.js";

const router = express.Router();
const allowedModels = new Set([
    "gemini-3.8-flash", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite",
    "gemini-flash-latest", "gemini-2.5-flash",
]);
const validModel = (value) => typeof value === "string" && /^gemini-[a-z0-9.-]{1,65}$/.test(value);

router.post("/speech", trackTool("ai-voice"), async (req, res) => {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text || text.length > 5000) {
        return res.status(400).json({ success: false, message: "Enter 1 to 5,000 characters to export speech." });
    }
    const key = process.env.GEMINI_API_KEY;
    if (!key) return res.status(503).json({ success: false, message: "AI speech is not configured." });

    const disconnected = new AbortController();
    const abort = () => disconnected.abort();
    res.once("close", abort);
    try {
        if (!await takeBudget(req, "gemini", 1, 90, 60 * 60 * 1000)) {
            return res.status(429).json({ success: false, message: "AI request limit reached. Try again later." });
        }
        const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": key },
            signal: AbortSignal.any([AbortSignal.timeout(45000), disconnected.signal]),
            body: JSON.stringify({
                model: "gemini-3.8-flash-lite-tts",
                input: [{ type: "user_input", content: [{ type: "text", text }] }],
                response_format: { type: "audio" },
                generation_config: { speech_config: [{ voice: "Kore" }] },
            }),
        });
        if (!upstream.ok) {
            await upstream.body?.cancel();
            return res.status(upstream.status === 429 ? 429 : 502)
                .json({ success: false, message: "Speech could not be generated. Please try again." });
        }
        const data = await upstream.json();
        const audio = data.steps?.filter((step) => step.type === "model_output")
            .flatMap((step) => step.content || []).find((part) => part.type === "audio" && part.data);
        const wav = audio?.mime_type === "audio/wav" ? Buffer.from(audio.data, "base64") : null;
        if (!wav || wav.length <= 44 || wav.toString("ascii", 0, 4) !== "RIFF" || wav.toString("ascii", 8, 12) !== "WAVE") {
            return res.status(502).json({ success: false, message: "The speech service returned no playable audio." });
        }
        res.set("Cache-Control", "no-store");
        return await sendDownload(res, wav, "audio/wav", "nexora-speech.wav");
    } catch {
        if (!res.headersSent && !res.destroyed) {
            return res.status(503).json({ success: false, message: "Speech generation is temporarily unavailable." });
        }
    } finally {
        res.off("close", abort);
    }
});

router.post("/generate", trackTool(({ body }) => ["ai-chat", "ai-files", "ai-presentation", "career-analyzer", "cv-maker"].includes(body?.tool) ? body.tool : "gemini"), async (req, res) => {
    const { model, stream, contents, systemInstruction, generationConfig } = req.body || {};
    const configuredModel = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const selectedModel = model === "default" ? configuredModel : model;
    const instruction = systemInstruction?.parts?.[0]?.text ?? "";
    const validContents = Array.isArray(contents) && contents.length >= 1 && contents.length <= 40 &&
        contents.every((item) => ["user", "model"].includes(item?.role) &&
            Array.isArray(item.parts) && item.parts.length === 1 &&
            typeof item.parts[0]?.text === "string" && item.parts[0].text.length <= 150000);
    if (!validModel(selectedModel) || (!allowedModels.has(selectedModel) && selectedModel !== configuredModel) ||
        typeof stream !== "boolean" || !validContents || typeof instruction !== "string" ||
        instruction.length > 120000 || contents.reduce((sum, item) => sum + item.parts[0].text.length, instruction.length) > 300000) {
        return res.status(400).json({ error: { message: "Invalid AI request." } });
    }

    const key = process.env.GEMINI_API_KEY;
    if (!key) return res.status(503).json({ error: { message: "AI service is not configured." } });
    try {
        if (!await takeBudget(req, "gemini", 1, 90, 60 * 60 * 1000)) {
            return res.status(429).json({ error: { message: "AI request limit reached. Try again later." } });
        }
    } catch (error) {
        console.error("AI quota service unavailable:", error.code || error.name);
        return res.status(503).json({ error: { message: "AI service is temporarily unavailable." } });
    }

    const body = {
        contents: contents.map(({ role, parts }) => ({ role, parts: [{ text: parts[0].text }] })),
        generationConfig: {
            temperature: generationConfig?.temperature === 0.4 ? 0.4 : 0.7,
            maxOutputTokens: 4096,
            ...(generationConfig?.thinkingConfig?.thinkingLevel === "minimal" &&
                ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"].includes(selectedModel)
                ? { thinkingConfig: { thinkingLevel: "minimal" } } : {}),
        },
        ...(instruction ? { systemInstruction: { parts: [{ text: instruction }] } } : {}),
    };

    const disconnect = new AbortController();
    const abort = () => disconnect.abort();
    res.once("close", abort);
    const method = stream ? "streamGenerateContent?alt=sse" : "generateContent";
    try {
        const upstream = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:${method}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-goog-api-key": key },
                body: JSON.stringify(body),
                signal: AbortSignal.any([disconnect.signal, AbortSignal.timeout(60000)]),
            },
        );
        if (!upstream.ok) {
            await upstream.body?.cancel();
            const status = [404, 429, 503].includes(upstream.status) ? upstream.status : 502;
            return res.status(status).json({ error: { message: "AI service could not complete this request." } });
        }
        res.set("Cache-Control", "no-store");
        res.type(upstream.headers.get("content-type") || "application/json");
        if (!upstream.body) return res.end();
        const reader = upstream.body.getReader();
        try {
            while (!res.destroyed) {
                const { value, done } = await reader.read();
                if (done || res.destroyed) break;
                if (!res.write(value)) await once(res, "drain", { signal: disconnect.signal });
            }
            if (!res.destroyed) res.end();
        } finally {
            await reader.cancel().catch(() => {});
            reader.releaseLock();
        }
    } catch (error) {
        if (res.destroyed) return;
        if (!res.headersSent) {
            res.status(503).json({ error: { message: "AI service is temporarily unavailable." } });
        } else {
            res.destroy();
        }
    } finally {
        res.off("close", abort);
    }
});

export default router;
