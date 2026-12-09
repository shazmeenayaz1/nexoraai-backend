import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, test } from "node:test";
import { Document, Packer, Paragraph } from "docx";
import express from "express";
import app from "../app.js";
import { sendDownload } from "../Config/sendPayload.js";
import Workspace from "../Models/workspaceModel.js";
import User from "../Models/userModel.js";
import { cancelSubscription, upgradeSubscription } from "../Controllers/subscriptionController.js";

const largeOutput = Buffer.alloc(5 * 1024 * 1024, 97);
let server;
let baseUrl;

before(async () => {
    const harness = express();
    harness.get("/test-download", (req, res) => {
        return sendDownload(res, largeOutput, "application/octet-stream", "sample.bin");
    });
    harness.use(app);
    server = harness.listen(0, "127.0.0.1");
    await once(server, "listening");
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
    if (!server) return;
    server.closeAllConnections();
    return new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
    });
});

function request(path, options) {
    return fetch(baseUrl + path, { signal: AbortSignal.timeout(10000), ...options });
}

function upload(bytes, filename) {
    const body = new FormData();
    body.append("file", new Blob([bytes]), filename);
    return { method: "POST", body };
}

test("health and anonymous protection work without a database request", async () => {
    const health = await request("/");
    assert.equal(health.status, 200);
    assert.match((await health.json()).message, /Nexora AI/);

    for (const path of ["/api/auth/me", "/api/workspace", "/api/admin/overview"]) {
        const response = await request(path);
        assert.equal(response.status, 401);
        assert.equal((await response.json()).success, false);
    }
});

test("Gemini rejects an unsupported model before contacting the provider", async () => {
    const response = await request("/api/gemini/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model: "unsupported-model",
            stream: false,
            contents: [{ role: "user", parts: [{ text: "Sample prompt" }] }],
        }),
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.message, "Invalid AI request.");
});

test("the public catalog exposes only Free and Demo; stored account data requires authentication", async () => {
    const response = await request("/api/subscription/plans");
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).plans.map(({ id }) => id), ["Free", "Demo"]);
    for (const [path, method] of [
        ["/api/workspace/summary", "GET"],
        ["/api/admin/usage", "GET"],
        ["/api/admin/settings", "PUT"],
        ["/api/drafts/cv-maker", "GET"],
        ["/api/drafts/ai-presentation", "DELETE"],
        ["/api/usage", "POST"],
    ]) assert.equal((await request(path, { method })).status, 401, path);
});

test("career analysis preserves zero matches and accepts numeric experience", async () => {
    const response = await request("/api/career/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole: "Frontend Developer", skills: ["Oboe"], experience: 0 }),
    });
    assert.equal(response.status, 200);
    const { analysis } = await response.json();
    assert.deepEqual(analysis.matchedSkills, []);
    assert.equal(analysis.overallScore, 0);
});

test("canceling a streaming Gemini request aborts upstream and leaves the server healthy", async (context) => {
    const fetchHttp = globalThis.fetch;
    const original = Object.fromEntries(["GEMINI_API_KEY", "NODE_ENV", "VERCEL"].map((key) => [key, process.env[key]]));
    process.env.GEMINI_API_KEY = "test-key";
    process.env.NODE_ENV = "test";
    delete process.env.VERCEL;
    context.after(() => {
        for (const [key, value] of Object.entries(original)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
    });

    let notifyUpstreamAbort;
    const upstreamAborted = new Promise((resolve) => { notifyUpstreamAbort = resolve; });
    context.mock.method(globalThis, "fetch", (url, options) => {
        if (!String(url).startsWith("https://generativelanguage.googleapis.com/")) return fetchHttp(url, options);
        const { signal } = options;
        const body = new ReadableStream({
            start(controller) {
                controller.enqueue(new TextEncoder().encode('data: {"test":true}\n\n'));
                signal.addEventListener("abort", () => {
                    controller.error(signal.reason);
                    notifyUpstreamAbort();
                }, { once: true });
            },
        });
        return Promise.resolve(new Response(body, { headers: { "Content-Type": "text/event-stream" } }));
    });

    const client = new AbortController();
    const response = await request("/api/gemini/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model: "gemini-3.1-flash-lite",
            stream: true,
            contents: [{ role: "user", parts: [{ text: "Test streaming." }] }],
        }),
        signal: AbortSignal.any([client.signal, AbortSignal.timeout(10000)]),
    });
    assert.equal(response.status, 200);
    const reader = response.body.getReader();
    assert.match(new TextDecoder().decode((await reader.read()).value), /"test":true/);
    client.abort();
    await assert.rejects(reader.read());
    await Promise.race([
        upstreamAborted,
        once(AbortSignal.timeout(4000), "abort").then(() => assert.fail("upstream was not aborted")),
    ]);
    assert.equal((await request("/")).status, 200);
});

test("Word converts to PDF and the PDF converts back to a Word document", async () => {
    const document = await Packer.toBuffer(new Document({
        sections: [{ children: [new Paragraph("Nexora converter test.")] }],
    }));
    const pdf = await request("/api/converter/word-to-pdf", upload(document, "sample.docx"));
    assert.equal(pdf.status, 200);
    const bytes = Buffer.from(await pdf.arrayBuffer());
    assert.equal(bytes.subarray(0, 4).toString(), "%PDF");

    const word = await request("/api/converter/pdf-to-word", upload(bytes, "sample.pdf"));
    assert.equal(word.status, 200);
    assert.equal(Buffer.from(await word.arrayBuffer()).subarray(0, 2).toString(), "PK");
});

test("large downloads stream the complete output without a content-length header", async () => {
    const response = await request("/test-download");
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-length"), null);
    assert.match(response.headers.get("transfer-encoding"), /chunked/);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), largeOutput);
});

test("AI Files stores the file type as part of the file record", async () => {
    const workspace = new Workspace({
        user: "507f1f77bcf86cd799439011",
        aiFiles: { files: [{ id: "sample", name: "sample.txt", type: "TXT", content: "Sample" }] },
    });
    await workspace.validate();
    assert.equal(workspace.aiFiles.files[0].type, "TXT");
    assert.equal(workspace.aiFiles.files[0].content, "Sample");
});

test("invalid inputs return client errors for converters, translation, presentation and career analysis", async () => {
    for (const [path, options] of [
        ["/api/converter/word-to-pdf", upload("not a Word document", "sample.docx")],
        ["/api/converter/pdf-to-word", upload("not a PDF", "sample.pdf")],
        ["/api/converter/image-to-pdf", upload("not an image", "sample.png")],
        ...[
            ["/api/translator/translate", { text: { invalid: true } }],
            ["/api/gemini/speech", { text: "" }],
            ["/api/presentation/generate-pptx", { slides: [null] }],
            ["/api/career/analyze", { targetRole: [] }],
        ].map(([url, body]) => [url, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        }]),
    ]) {
        const response = await request(path, options);
        assert.equal(response.status, 400, path);
        assert.equal((await response.json()).success, false);
    }
});

test("user responses redact password, one-time codes and session version", () => {
    const user = new User({
        name: "Example", email: "fixture@example.invalid", phone: "123456",
        password: "fixture-hash", verifycode: "123456", forgotpasswordcode: "234567", sessionVersion: 2,
    });
    const serialized = user.toJSON();
    assert.equal(serialized.name, "Example");
    for (const field of ["password", "verifycode", "verifycodeexp",
        "forgotpasswordcode", "forgotpasswordcodeexp", "sessionVersion"]) {
        assert.equal(Object.hasOwn(serialized, field), false);
    }
});

test("paid plan names are rejected even for an admin", async (context) => {
    const update = context.mock.method(User, "findOneAndUpdate", () => assert.fail("Paid activation must not update a user"));
    const response = {
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
    };
    for (const plan of ["Pro", "Enterprise", "Other"]) {
        await upgradeSubscription({ body: { plan }, user: { role: "admin" } }, response);
        assert.equal(response.statusCode, 400);
        assert.equal(response.body.success, false);
    }
    assert.equal(update.mock.callCount(), 0);
});

test("plan writes are scoped to the verified caller and ignore billing or target fields", async (context) => {
    const update = context.mock.method(User, "findOneAndUpdate", (_filter, update) => ({
        select: async () => ({ subscription: update.$set.subscription }),
    }));
    const response = {
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
    };
    const user = { _id: "507f1f77bcf86cd799439011" };
    await upgradeSubscription({ body: { plan: "Demo", userId: "other", amountPaid: 100 }, user }, response);
    assert.equal(response.body.subscription.plan, "Demo");
    assert.deepEqual(update.mock.calls[0].arguments[0], { _id: user._id, isVerified: true });
    assert.deepEqual(Object.keys(update.mock.calls[0].arguments[1].$set.subscription).sort(),
        ["plan", "startDate", "status"]);

    await cancelSubscription({ user }, response);
    assert.equal(response.body.subscription.plan, "Free");
});

test("legacy paid records serialize as Free without exposing billing metadata", () => {
    const user = User.hydrate({
        subscription: { plan: "Pro", status: "active", amountPaid: 19, billingCycle: "monthly" },
    });
    const { subscription } = user.toJSON();
    assert.equal(subscription.plan, "Free");
    assert.equal(Object.hasOwn(subscription, "amountPaid"), false);
    assert.equal(user.subscription.plan, "Pro");
});
