import multer from "multer";
import cloudinary from "./cloudinary.js";
import { withDirectUpload } from "../Routes/transferRoutes.js";

export const parseProfileImage = withDirectUpload(multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
}).single("image"));

export async function storeProfileImage(file) {
    if (!file) return undefined;
    const result = await new Promise((resolve, reject) => {
        const upload = cloudinary.uploader.upload_stream({
            folder: "aiproject_users",
            allowed_formats: ["jpg", "jpeg", "png", "webp"],
            transformation: [{ width: 500, height: 500, crop: "limit" }],
        }, (error, image) => error ? reject(error) : resolve(image));
        upload.on("error", reject);
        upload.end(file.buffer);
    });
    return result.secure_url;
}
