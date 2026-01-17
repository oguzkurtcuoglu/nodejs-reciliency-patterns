const Colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  dim: '\x1b[2m'
};

class Semaphore {
  constructor(maxConcurrent) {
    this.maxConcurrent = maxConcurrent;
    this.current = 0;
    this.queue = [];
  }

  async acquire() {
    if (this.current < this.maxConcurrent) {
      this.current++;
      return true;
    }

    return new Promise((resolve) => {
      this.queue.push(resolve);
    });
  }

  release() {
    this.current--;
    
    if (this.queue.length > 0 && this.current < this.maxConcurrent) {
      this.current++;
      const next = this.queue.shift();
      next(true);
    }
  }

  tryAcquire() {
    if (this.current < this.maxConcurrent) {
      this.current++;
      return true;
    }
    return false;
  }

  getStatus() {
    return {
      current: this.current,
      max: this.maxConcurrent,
      queued: this.queue.length
    };
  }
}

class Bulkhead {
  constructor(options = {}) {
    this.name = options.name || 'Bulkhead';
    this.maxConcurrent = options.maxConcurrent || 3;
    this.timeout = options.timeout || 5000;
    this.semaphore = new Semaphore(this.maxConcurrent);
    this.requestCount = 0;
    this.rejectedCount = 0;
    this.completedCount = 0;
    
    this.log(`Başlatıldı [maxConcurrent: ${this.maxConcurrent}, timeout: ${this.timeout}ms]`);
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString().split('T')[1].slice(0, -1);
    const status = this.semaphore.getStatus();
    const slots = '●'.repeat(status.current) + '○'.repeat(status.max - status.current);
    
    let icon = '';
    let color = Colors.cyan;
    switch(type) {
      case 'success': icon = '✓'; color = Colors.green; break;
      case 'error': icon = '✗'; color = Colors.red; break;
      case 'warn': icon = '⚠'; color = Colors.yellow; break;
      case 'acquire': icon = '→'; color = Colors.magenta; break;
      case 'release': icon = '←'; color = Colors.cyan; break;
      default: icon = '●'; color = Colors.cyan;
    }
    
    console.log(`${Colors.dim}${timestamp}${Colors.reset} ${color}${icon}${Colors.reset} [BULK] [${slots}] ${message}`);
  }

  async execute(fn) {
    this.requestCount++;
    const reqId = this.requestCount;
    
    const acquired = this.semaphore.tryAcquire();
    
    if (!acquired) {
      this.rejectedCount++;
      this.log(`#${reqId} Reddedildi - bulkhead dolu (${this.semaphore.current}/${this.maxConcurrent})`, 'error');
      throw new Error('Bulkhead is full');
    }
    
    this.log(`#${reqId} Slot alındı (${this.semaphore.current}/${this.maxConcurrent})`, 'acquire');
    
    try {
      const result = await fn();
      this.completedCount++;
      this.log(`#${reqId} Tamamlandı`, 'success');
      return result;
    } catch (error) {
      this.log(`#${reqId} Hata: ${error.message}`, 'error');
      throw error;
    } finally {
      this.semaphore.release();
      this.log(`#${reqId} Slot bırakıldı (${this.semaphore.current}/${this.maxConcurrent})`, 'release');
    }
  }

  async executeWithQueue(fn) {
    this.requestCount++;
    const reqId = this.requestCount;
    
    const acquired = this.semaphore.tryAcquire();
    
    if (!acquired) {
      this.log(`#${reqId} Kuyrukta bekliyor (sıra: ${this.semaphore.queue.length + 1})`, 'warn');
      
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Bulkhead timeout')), this.timeout);
      });
      
      const acquirePromise = this.semaphore.acquire();
      
      try {
        await Promise.race([acquirePromise, timeoutPromise]);
      } catch (error) {
        this.rejectedCount++;
        this.log(`#${reqId} Timeout - kuyruktan çıkarıldı`, 'error');
        throw error;
      }
    }
    
    this.log(`#${reqId} Slot alındı (${this.semaphore.current}/${this.maxConcurrent})`, 'acquire');
    
    try {
      const result = await fn();
      this.completedCount++;
      this.log(`#${reqId} Tamamlandı`, 'success');
      return result;
    } catch (error) {
      this.log(`#${reqId} Hata: ${error.message}`, 'error');
      throw error;
    } finally {
      this.semaphore.release();
      this.log(`#${reqId} Slot bırakıldı (${this.semaphore.current}/${this.maxConcurrent})`, 'release');
    }
  }

  getStatus() {
    const semStatus = this.semaphore.getStatus();
    return {
      name: this.name,
      active: semStatus.current,
      maxConcurrent: this.maxConcurrent,
      queued: semStatus.queued,
      available: this.maxConcurrent - semStatus.current,
      totalRequests: this.requestCount,
      completed: this.completedCount,
      rejected: this.rejectedCount
    };
  }

  reset() {
    this.semaphore = new Semaphore(this.maxConcurrent);
    this.requestCount = 0;
    this.rejectedCount = 0;
    this.completedCount = 0;
    this.log('Sıfırlandı', 'warn');
  }
}

export { Bulkhead, Semaphore };

