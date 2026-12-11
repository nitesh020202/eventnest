import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { EMAIL_RE, PHONE_RE } from '../../../shared/formRules.js';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';
import { imageUpload, fileUrl } from '../lib/upload.js';
import { publicOrg } from '../lib/serialize.js';
import { validateBody } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { setOrgSession, clearOrgSession, currentOrg } from '../middleware/auth.js';

const router = Router();

const email = z.string().trim().toLowerCase().regex(EMAIL_RE, 'Enter a valid email address').max(254);

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Organization name is too short').max(100),
  email,
  phone: z.string().trim().regex(PHONE_RE, 'Enter a valid phone number'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password is too long') // bcrypt ignores anything past 72 bytes
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/\d/, 'Password must contain a number'),
  description: z.string().trim().max(1000).default(''),
});

const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

// multipart/form-data because the logo is uploaded in the same request
router.post('/signup', authLimiter, imageUpload.single('logo'), validateBody(signupSchema), async (req, res) => {
  const { name, email, phone, password, description } = req.body;

  const existing = await prisma.organization.findUnique({ where: { email } });
  if (existing) {
    throw new HttpError(409, 'An account with this email already exists', { email: 'This email is already registered' });
  }

  const org = await prisma.organization.create({
    data: {
      name,
      email,
      phone,
      description,
      passwordHash: await bcrypt.hash(password, 10),
      logoUrl: req.file ? fileUrl(req.file) : null,
    },
  });

  setOrgSession(res, org.id);
  res.status(201).json({ org: publicOrg(org) });
});

router.post('/login', authLimiter, validateBody(loginSchema), async (req, res) => {
  const { email, password } = req.body;
  const org = await prisma.organization.findUnique({ where: { email } });

  // Same message for "no such email" and "wrong password" so the form can't
  // be used to find out which emails have accounts.
  const valid = org && (await bcrypt.compare(password, org.passwordHash));
  if (!valid) throw new HttpError(401, 'Incorrect email or password');
  if (!org.isActive) throw new HttpError(403, 'Your organization has been deactivated. Contact support.');

  setOrgSession(res, org.id);
  res.json({ org: publicOrg(org) });
});

router.post('/logout', (req, res) => {
  clearOrgSession(res);
  res.status(204).end();
});

// Returns { org: null } instead of 401 so the app can check the session on load quietly
router.get('/me', async (req, res) => {
  const org = await currentOrg(req);
  res.json({ org: org && org.isActive ? publicOrg(org) : null });
});

export default router;
