import { Router } from 'express';
import { HttpError } from '../lib/httpError.js';
import { imageUpload, fileUrl } from '../lib/upload.js';
import { requireOrg } from '../middleware/auth.js';

const router = Router();

// Used by the event wizard and the page builder. Returns the URL to save.
router.post('/image', requireOrg, imageUpload.single('file'), (req, res) => {
  if (!req.file) throw new HttpError(400, 'No file was uploaded');
  res.status(201).json({ url: fileUrl(req.file) });
});

export default router;
