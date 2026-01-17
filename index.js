import express from 'express';
import circuitBreakerRoutes from './patterns/circuit-breaker/routes.js';
import rateLimiterRoutes from './patterns/rate-limiter/routes.js';
import bulkheadRoutes from './patterns/bulkhead/routes.js';

const app = express();
const port = 3000;

app.use('/api/cb', circuitBreakerRoutes);
app.use('/api/rate', rateLimiterRoutes);
app.use('/api/bulkhead', bulkheadRoutes);

app.listen(port, () => {
  console.log(`Resiliency Examples API http://localhost:${port} adresinde çalışıyor`);
  console.log('');
  console.log('Circuit Breaker:');
  console.log('  GET /api/cb/call   - Dış servis çağrısı');
  console.log('  GET /api/cb/status - Durum bilgisi');
  console.log('  GET /api/cb/reset  - Sıfırlama');
  console.log('');
  console.log('Rate Limiter:');
  console.log('  GET /api/rate/call   - Rate limit\'e tabi istek');
  console.log('  GET /api/rate/status - Token durumu');
  console.log('  GET /api/rate/reset  - Bucket sıfırlama');
  console.log('');
  console.log('Bulkhead:');
  console.log('  GET /api/bulkhead/call       - Yavaş servis (reject when full)');
  console.log('  GET /api/bulkhead/call-queue - Yavaş servis (queue when full)');
  console.log('  GET /api/bulkhead/status     - Durum bilgisi');
  console.log('  GET /api/bulkhead/reset      - Sıfırlama');
});
