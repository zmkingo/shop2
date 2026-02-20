import rateLimit from 'express-rate-limit';

export const createOrderLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: '下单过于频繁，请稍后再试' },
});
