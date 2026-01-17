const State = {
  CLOSED: 'CLOSED',
  OPEN: 'OPEN',
  HALF_OPEN: 'HALF_OPEN'
};

const Colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  dim: '\x1b[2m'
};

const stateColors = {
  [State.CLOSED]: Colors.green,
  [State.OPEN]: Colors.red,
  [State.HALF_OPEN]: Colors.yellow
};

class CircuitBreaker {
  constructor(options = {}) {
    this.name = options.name || 'CircuitBreaker';
    this.failureThreshold = options.failureThreshold || 3;
    this.resetTimeout = options.resetTimeout || 10000;
    
    this.state = State.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = null;
    this.halfOpenPermit = false;
    this.requestCount = 0;
    
    this.log(`Başlatıldı [threshold: ${this.failureThreshold}, timeout: ${this.resetTimeout}ms]`);
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString().split('T')[1].slice(0, -1);
    const stateColor = stateColors[this.state];
    const stateLabel = `${stateColor}[${this.state}]${Colors.reset}`;
    
    let icon = '';
    switch(type) {
      case 'success': icon = `${Colors.green}✓${Colors.reset}`; break;
      case 'error': icon = `${Colors.red}✗${Colors.reset}`; break;
      case 'warn': icon = `${Colors.yellow}⚠${Colors.reset}`; break;
      case 'state': icon = `${Colors.magenta}◆${Colors.reset}`; break;
      default: icon = `${Colors.cyan}●${Colors.reset}`;
    }
    
    console.log(`${Colors.dim}${timestamp}${Colors.reset} ${icon} ${stateLabel} ${message}`);
  }

  changeState(newState, reason) {
    const oldState = this.state;
    this.state = newState;
    this.log(`${stateColors[oldState]}${oldState}${Colors.reset} → ${stateColors[newState]}${newState}${Colors.reset} (${reason})`, 'state');
  }

  async call(fn) {
    this.requestCount++;
    const reqId = this.requestCount;
    const stateAtStart = this.state;
    
    if (this.state === State.OPEN) {
      const elapsed = Date.now() - this.lastFailureTime;
      const remaining = this.resetTimeout - elapsed;
      
      if (elapsed >= this.resetTimeout) {
        if (this.halfOpenPermit) {
          this.log(`#${reqId} Reddedildi - test devam ediyor`, 'warn');
          throw new Error('Circuit breaker is OPEN (test in progress)');
        }
        this.halfOpenPermit = true;
        this.changeState(State.HALF_OPEN, 'timeout doldu, test başlıyor');
        this.log(`#${reqId} Test isteği olarak seçildi`, 'info');
      } else {
        this.log(`#${reqId} Reddedildi - ${Math.ceil(remaining/1000)}s kaldı`, 'warn');
        throw new Error('Circuit breaker is OPEN');
      }
    } else if (this.state === State.HALF_OPEN && this.halfOpenPermit) {
      this.log(`#${reqId} Reddedildi - test devam ediyor`, 'warn');
      throw new Error('Circuit breaker is OPEN (test in progress)');
    }

    this.log(`#${reqId} İstek gönderiliyor...`, 'info');

    try {
      const result = await fn();
      this.onSuccess(reqId, stateAtStart);
      return result;
    } catch (error) {
      this.onFailure(reqId, stateAtStart);
      throw error;
    }
  }

  onSuccess(reqId, stateAtStart) {
    if (this.state === State.OPEN && stateAtStart === State.CLOSED) {
      this.log(`#${reqId} Başarılı (in-flight, ignored - circuit zaten OPEN)`, 'info');
      return;
    }
    
    this.failureCount = 0;
    this.successCount++;
    
    this.log(`#${reqId} Başarılı (toplam: ${this.successCount})`, 'success');
    
    if (this.state === State.HALF_OPEN) {
      this.changeState(State.CLOSED, 'test başarılı');
      this.halfOpenPermit = false;
    }
  }

  onFailure(reqId, stateAtStart) {
    if (this.state === State.OPEN && stateAtStart === State.CLOSED) {
      this.log(`#${reqId} Başarısız (in-flight, ignored - circuit zaten OPEN)`, 'info');
      return;
    }
    
    this.failureCount++;
    this.lastFailureTime = Date.now();
    
    this.log(`#${reqId} Başarısız (failures: ${this.failureCount}/${this.failureThreshold})`, 'error');
    
    if (this.state === State.HALF_OPEN) {
      this.changeState(State.OPEN, 'test başarısız');
      this.halfOpenPermit = false;
    } else if (this.failureCount >= this.failureThreshold) {
      this.changeState(State.OPEN, `${this.failureThreshold} ardışık hata`);
    }
  }

  getStatus() {
    return {
      state: this.state,
      failureCount: this.failureCount,
      successCount: this.successCount,
      failureThreshold: this.failureThreshold,
      resetTimeout: this.resetTimeout,
      lastFailureTime: this.lastFailureTime,
      halfOpenPermit: this.halfOpenPermit
    };
  }

  reset() {
    this.state = State.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = null;
    this.halfOpenPermit = false;
    this.requestCount = 0;
    this.log('Manuel sıfırlama yapıldı', 'state');
  }
}

export { CircuitBreaker, State };

