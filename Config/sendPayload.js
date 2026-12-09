import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const CHUNK_SIZE = 64 * 1024;
const STREAM_THRESHOLD = 4 * 1024 * 1024;

export function sendPayload(res, bytes) {
    if (bytes.length <= STREAM_THRESHOLD) return res.send(bytes);
    res.removeHeader("Content-Length");
    function* chunks() {
        for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
            yield bytes.subarray(offset, offset + CHUNK_SIZE);
        }
    }
    return pipeline(Readable.from(chunks(), { objectMode: false }), res).catch(() => {
        if (!res.destroyed) res.destroy();
    });
}

export function sendDownload(res, bytes, contentType, filename) {
    const safeName = filename.replace(/[^\x20-\x7E]|["\\]/g, "_");
    const encoded = encodeURIComponent(filename.toWellFormed()).replace(/['()*]/g,
        (character) => "%" + character.charCodeAt(0).toString(16).toUpperCase());
    res.type(contentType);
    res.set("Content-Disposition", `attachment; filename="${safeName}"; filename*=UTF-8''${encoded}`);
    return sendPayload(res, bytes);
}
