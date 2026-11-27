import { v2 as cloudinary } from "cloudinary";
import streamifier from "streamifier";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const uploadBufferToFirebaseStorage = async ({ buffer, path }) => {
  return new Promise((resolve, reject) => {
    const cleanFileName = path
      .replace(/\.pdf$/i, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_");

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: "image",
        folder: "ExamNotesAI",
        public_id: cleanFileName,
        format: "pdf",
        overwrite: true,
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
