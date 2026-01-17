const Colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  dim: '\x1b[2m'
};

class TokenBucket {
  constructor(options = {}) {
    this.bucketSize = options.bucketSize || 10;
    this.refillRate = options.refillRate || 2;
    this.tokens = this.bucketSize;
    this.lastRefill = Date.now();
  }

  refill() {
    const now = Date.now();
    const elapsed = (now - this.lastRefill) / 1000;
    const tokensToAdd = Math.floor(elapsed * this.refillRate);
    
    if (tokensToAdd > 0) {
      this.tokens = Math.min(this.bucketSize, this.tokens + tokensToAdd);
      this.lastRefill = now;
    }
  }

  consume(count = 1) {
    this.refill();
    
    if (this.tokens >= count) {
      this.tokens -= count;
      return true;
    }
    
    return false;
  }

  getStatus() {
    this.refill();
    return {
      tokens: this.tokens,
      bucketSize: this.bucketSize,
      refillRate: this.refillRate
    };
  }

  reset() {
    this.tokens = this.bucketSize;
    this.lastRefill = Date.now();
  }
}

class RateLimiter {
  constructor(options = {}) {
    this.name = options.name || 'RateLimiter';
    this.bucketSize = options.bucketSize || 10;
    this.refillRate = options.refillRate || 2;
    this.buckets = new Map();
    this.requestCount = 0;
    
    this.log(`Başlatıldı [bucketSize: ${this.bucketSize}, refillRate: ${this.refillRate}/s]`);
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString().split('T')[1].slice(0, -1);
    
    let icon = '';
    let color = Colors.cyan;
    switch(type) {
      case 'success': icon = '✓'; color = Colors.green; break;
      case 'error': icon = '✗'; color = Colors.red; break;
      case 'warn': icon = '⚠'; color = Colors.yellow; break;
      case 'limit': icon = '◆'; color = Colors.magenta; break;
      default: icon = '●'; color = Colors.cyan;
    }
    
    console.log(`${Colors.dim}${timestamp}${Colors.reset} ${color}${icon}${Colors.reset} [RATE] ${message}`);
  }

  getBucket(key) {
    if (!this.buckets.has(key)) {
      this.buckets.set(key, new TokenBucket({
        bucketSize: this.bucketSize,
        refillRate: this.refillRate
      }));
      this.log(`Yeni bucket oluşturuldu: ${key}`, 'info');
    }
    return this.buckets.get(key);
  }

  tryConsume(key, count = 1) {
    this.requestCount++;
    const reqId = this.requestCount;
    const bucket = this.getBucket(key);
    const status = bucket.getStatus();
    
    if (bucket.consume(count)) {
      this.log(`#${reqId} [${key}] İzin verildi (kalan: ${status.tokens - count}/${this.bucketSize})`, 'success');
      return {
        allowed: true,
        remaining: status.tokens - count,
        limit: this.bucketSize,
        resetIn: Math.ceil((this.bucketSize - status.tokens + count) / this.refillRate)
      };
    }
    
    const resetIn = Math.ceil((1) / this.refillRate);
    this.log(`#${reqId} [${key}] Reddedildi - limit aşıldı (${resetIn}s sonra token)`, 'limit');
    return {
      allowed: false,
      remaining: 0,
      limit: this.bucketSize,
      resetIn: resetIn
    };
  }

  getStatus(key) {
    const bucket = this.getBucket(key);
    return {
      key,
      ...bucket.getStatus(),
      totalRequests: this.requestCount,
      activeBuckets: this.buckets.size
    };
  }

  reset(key) {
    if (key) {
      const bucket = this.getBucket(key);
      bucket.reset();
      this.log(`Bucket sıfırlandı: ${key}`, 'warn');
    } else {
      this.buckets.clear();
      this.requestCount = 0;
      this.log('Tüm bucket\'lar sıfırlandı', 'warn');
    }
  }

  cleanupExpiredBuckets(maxAge = 60000) {
    const now = Date.now();
    let cleaned = 0;
    
    for (const [key, bucket] of this.buckets.entries()) {
      if (now - bucket.lastRefill > maxAge && bucket.tokens === this.bucketSize) {
        this.buckets.delete(key);
        cleaned++;
      }
    }
    
    if (cleaned > 0) {
      this.log(`${cleaned} eski bucket temizlendi`, 'info');
    }
  }
}

export { RateLimiter, TokenBucket };

