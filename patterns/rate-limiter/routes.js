import { Router } from 'express';
import { RateLimiter } from './index.js';

const router = Router();

const rateLimiter = new RateLimiter({
  name: 'APIRateLimiter',
  bucketSize: 10,
  refillRate: 2
});

const getClientKey = (req) => {
  return req.ip || req.connection.remoteAddress || 'unknown';
};

router.get('/call', (req, res) => {
  const clientKey = getClientKey(req);
  const result = rateLimiter.tryConsume(clientKey);
  
  res.set({
    'X-RateLimit-Limit': result.limit,
    'X-RateLimit-Remaining': result.remaining,
    'X-RateLimit-Reset': result.resetIn
  });
  
  if (result.allowed) {
    res.json({
      success: true,
      message: 'İstek başarılı',
      rateLimit: {
        remaining: result.remaining,
        limit: result.limit,
        resetIn: `${result.resetIn}s`
      },
      timestamp: new Date().toISOString()
    });
  } else {
    res.status(429).json({
      success: false,
      error: 'Too Many Requests',
      message: 'Rate limit aşıldı, lütfen bekleyin',
      rateLimit: {
        remaining: 0,
        limit: result.limit,
        resetIn: `${result.resetIn}s`
      },
      timestamp: new Date().toISOString()
    });
  }
});

router.get('/status', (req, res) => {
  const clientKey = getClientKey(req);
  res.json(rateLimiter.getStatus(clientKey));
});

router.get('/reset', (req, res) => {
  const clientKey = getClientKey(req);
  rateLimiter.reset(clientKey);
  res.json({
    message: 'Rate limiter sıfırlandı',
    status: rateLimiter.getStatus(clientKey)
  });
});

router.get('/reset-all', (req, res) => {
  rateLimiter.reset();
  res.json({
    message: 'Tüm bucket\'lar sıfırlandı'
  });
});

export default router;

