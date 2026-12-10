import fs from "fs/promises";
import path from "path";
import { nanoid } from "nanoid";
import { v2 as cloudinary } from "cloudinary";

const FOLDER = "eventhub";
const EXT = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/gif": ".gif" };

const cloudReady = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );

let configured = false;
function client() {
  if (!configured) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

// Saves an uploaded image (multer memory file) and returns the URL to store in MongoDB
export async function saveImage(file) {
  if (cloudReady()) {
    return new Promise((resolve, reject) => {
      client()
        .uploader.upload_stream(
          { folder: FOLDER, resource_type: "image" },
          (err, result) => (err ? reject(err) : resolve(result.secure_url))
        )
        .end(file.buffer);
    });
  }

  if (process.env.NODE_ENV === "production") {
    const err = new Error("Image storage is not configured");
    err.status = 500;
    throw err;
  }

  // local development fallback: write to server/uploads
  await fs.mkdir("uploads", { recursive: true });
  const name = `${Date.now()}-${nanoid(6)}${EXT[file.mimetype] || ".png"}`;
  await fs.writeFile(path.join("uploads", name), file.buffer);
  return `/uploads/${name}`;
}

// Deletes an image we stored earlier. Never throws.
export async function deleteImage(url) {
  try {
    if (!url) return;

    if (url.startsWith("/uploads/")) {
      await fs.unlink(path.join("uploads", path.basename(url))); // basename blocks path tricks
      return;
    }

    const m = /\/image\/upload\/(?:v\d+\/)?(eventhub\/[\w-]+)\.\w+$/.exec(url);
    if (m && cloudReady()) await client().uploader.destroy(m[1]);
  } catch (err) {
    console.error("Image delete failed:", err.message);
  }
}