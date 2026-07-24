import { v2 as cloudinary } from "cloudinary";
import streamifier from "streamifier";

// Configure Cloudinary once at startup
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const uploadBufferToFirebaseStorage = async ({ buffer, path }) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: "image",
        public_id: path.replace(/\.pdf$/i, ""),
        format: "pdf",
        // BUG FIX: This flag forces the browser to instantly download the PDF
        // instead of opening it in Chrome's PDF viewer, avoiding the 401 error.
        flags: "attachment",
      },
      (error, result) => {
        if (error) {
          console.error("Cloudinary Upload Error:", error);
          return reject(error);
        }
        resolve({
          path: result.public_id,
          downloadUrl: result.secure_url,
        });
      }
    );

    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};
