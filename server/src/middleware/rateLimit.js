import rateLimit from 'express-rate-limit';

function limiter(windowMinutes, limit, message) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: message },
  });
}

export const authLimiter = limiter(15, 20, 'Too many login attempts. Try again in a few minutes.');
export const registerLimiter = limiter(10, 30, 'Too many registrations from this network. Try again later.');
export const publicUploadLimiter = limiter(10, 20, 'Too many uploads. Try again later.');
export const reportLimiter = limiter(60, 5, 'You have sent too many reports. Try again later.');
