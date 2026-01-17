import express from 'express';
import circuitBreakerRoutes from './patterns/circuit-breaker/routes.js';

const app = express();
const port = 3000;

app.use('/api/cb', circuitBreakerRoutes);

app.listen(port, () => {
  console.log(`Resiliency Examples API http://localhost:${port} adresinde çalışıyor`);
});
