import dotenv from 'dotenv';

dotenv.config({ quiet: true });

for (const key of ['DATABASE_URL', 'JWT_SECRET']) {
  if (!process.env[key]) {
    throw new Error(`Missing environment variable ${key}. Copy .env.example to .env and fill it in.`);
  }
}

const isProd = process.env.NODE_ENV === 'production';

if (isProd && process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production.');
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  isProd,
  jwtSecret: process.env.JWT_SECRET,
  appUrl: (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, ''),
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  mailFrom: process.env.MAIL_FROM || 'EventNest <no-reply@eventnest.local>',
};
