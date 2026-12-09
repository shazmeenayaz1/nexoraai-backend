import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import multer from "multer";

// Cloudinary Config
cloudinary.config({
    cloud_name: process.env.Cloudinaryname,
    api_key: process.env.Cloudinarykey,
    api_secret: process.env.Cloudinarysecret,
});

// Cloudinary Storage for Multer
const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: "uploads",          // Cloudinary folder name
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
    },
});

// Reusable Upload Middleware
const uploadImage = multer({ storage });

export default uploadImage;
