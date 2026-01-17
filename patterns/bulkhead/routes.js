import { Router } from 'express';
import { Bulkhead } from './index.js';

const router = Router();

const bulkhead = new Bulkhead({
  name: 'SlowServiceBulkhead',
  maxConcurrent: 3,
  timeout: 5000
});

const simulateSlowService = (duration = 2000) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        message: 'Yavaş servis tamamlandı',
        duration: `${duration}ms`,
        timestamp: new Date().toISOString()
      });
    }, duration);
  });
};

const simulateFastService = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        message: 'Hızlı servis tamamlandı',
        duration: '100ms',
        timestamp: new Date().toISOString()
      });
    }, 100);
  });
};

router.get('/call', async (req, res) => {
  const duration = parseInt(req.query.duration) || 2000;
  
  try {
    const result = await bulkhead.execute(() => simulateSlowService(duration));
    res.json({
      success: true,
      bulkhead: bulkhead.getStatus(),
      result
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      error: error.message,
      bulkhead: bulkhead.getStatus()
    });
  }
});

router.get('/call-queue', async (req, res) => {
  const duration = parseInt(req.query.duration) || 2000;
  
  try {
    const result = await bulkhead.executeWithQueue(() => simulateSlowService(duration));
    res.json({
      success: true,
      bulkhead: bulkhead.getStatus(),
      result
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      error: error.message,
      bulkhead: bulkhead.getStatus()
    });
  }
});

router.get('/fast', async (req, res) => {
  try {
    const result = await bulkhead.execute(simulateFastService);
    res.json({
      success: true,
      bulkhead: bulkhead.getStatus(),
      result
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      error: error.message,
      bulkhead: bulkhead.getStatus()
    });
  }
});

router.get('/status', (req, res) => {
  res.json(bulkhead.getStatus());
});

router.get('/reset', (req, res) => {
  bulkhead.reset();
  res.json({
    message: 'Bulkhead sıfırlandı',
    status: bulkhead.getStatus()
  });
});

export default router;

