import { Router } from 'express';
import { CircuitBreaker } from './index.js';

const router = Router();

const circuitBreaker = new CircuitBreaker({
  name: 'ExternalServiceCB',
  failureThreshold: 3,
  resetTimeout: 5000
});

const simulateExternalService = () => {
  return new Promise((resolve, reject) => {
    const isSuccess = Math.random() > 0.5;
    
    setTimeout(() => {
      if (isSuccess) {
        resolve({ data: 'Dış servis başarılı yanıt verdi', timestamp: new Date().toISOString() });
      } else {
        reject(new Error('Dış servis hatası'));
      }
    }, 100);
  });
};

router.get('/call', async (req, res) => {
  try {
    const result = await circuitBreaker.call(simulateExternalService);
    res.json({
      success: true,
      circuitState: circuitBreaker.getStatus().state,
      result
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      circuitState: circuitBreaker.getStatus().state,
      error: error.message
    });
  }
});

router.get('/status', (req, res) => {
  res.json(circuitBreaker.getStatus());
});

router.get('/reset', (req, res) => {
  circuitBreaker.reset();
  res.json({
    message: 'Circuit breaker sıfırlandı',
    status: circuitBreaker.getStatus()
  });
});

export default router;

