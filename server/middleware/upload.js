import multer from "multer";
import path from "path";
import fs from "fs";
import { nanoid } from "nanoid";

fs.mkdirSync("uploads", { recursive: true });

const storage = multer.diskStorage({
  destination: "uploads",
  filename: (req, file, cb) =>
    cb(null, `${Date.now()}-${nanoid(6)}${path.extname(file.originalname).toLowerCase()}`),
});

const fileFilter = (req, file, cb) => {
  if (/^image\/(png|jpe?g|webp|gif)$/.test(file.mimetype)) return cb(null, true);
  const err = new Error("Only image files are allowed");
  err.status = 400;
  cb(err);
};

export default multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
});