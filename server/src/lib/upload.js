import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { HttpError } from './httpError.js';

export const UPLOAD_DIR = path.resolve(import.meta.dirname, '../../uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const IMAGE_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};
const ATTACHMENT_TYPES = { ...IMAGE_TYPES, 'application/pdf': '.pdf' };

const MAX_SIZE = 5 * 1024 * 1024;

function createUploader(allowed, errorMessage) {
  const storage = multer.diskStorage({
    destination: UPLOAD_DIR,
    // The extension comes from our own whitelist, never from the user's file
    // name, so nobody can upload "page.html" and have it served as HTML.
    filename: (req, file, cb) => {
      cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${allowed[file.mimetype]}`);
    },
  });

  return multer({
    storage,
    limits: { fileSize: MAX_SIZE, files: 1 },
    fileFilter: (req, file, cb) => {
      if (allowed[file.mimetype]) cb(null, true);
      else cb(new HttpError(400, errorMessage));
    },
  });
}

export const imageUpload = createUploader(IMAGE_TYPES, 'Only JPG, PNG, WEBP or GIF images are allowed');
export const attachmentUpload = createUploader(ATTACHMENT_TYPES, 'Only images or PDF files are allowed');

export const fileUrl = (file) => `/uploads/${file.filename}`;
