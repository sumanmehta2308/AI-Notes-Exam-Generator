import { v2 as cloudinary } from "cloudinary";
import streamifier from "streamifier";
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});
export const uploadBufferToFirebaseStorage = async ({ buffer, path }) => {
  return new Promise((resolve, reject) => {
    const cleanPath = path.replace(/\.pdf$/i, "");
    const parts = cleanPath.split("/");
    const fileName = parts.pop(); // "ExamNotesAI"
    const subFolder = parts.join("/"); // "users/123/notes/456"
    const targetFolder = subFolder ? `ExamNotesAI/${subFolder}` : "ExamNotesAI";

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: "image",
        folder: targetFolder,
        public_id: fileName,
        format: "pdf",
        overwrite: true,
        // Browser mein PDF open hone ki jagah direct download trigger karega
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
