/**
 * Behavioral Biometrics Tracker
 * 
 * Simulates a client-side tracker that captures behavioral signals:
 * - timeToSubmit: Time taken to complete the form
 * - mouseVelocityVariance: Variance in mouse movement (high = jerky, low = smooth/bot)
 * - backspaceCount: Number of corrections made
 */

class BiometricsTracker {
  constructor() {
    this.reset();
  }

  reset() {
    this.startTime = Date.now();
    this.backspaceCount = 0;
    this.mouseMoves = [];
    this.lastMouseMove = Date.now();
    this.isRunning = false;
  }

  start() {
    this.reset();
    this.isRunning = true;

    this.mouseHandler = (e) => {
      if (!this.isRunning) return;
      const now = Date.now();
      const dt = now - this.lastMouseMove;
      if (dt > 0 && dt < 1000) {
        // Track the interval between mouse movements
        this.mouseMoves.push(dt);
      }
      this.lastMouseMove = now;
    };

    this.keyHandler = (e) => {
      if (!this.isRunning) return;
      if (e.key === 'Backspace' || e.key === 'Delete') {
        this.backspaceCount++;
      }
    };

    window.addEventListener('mousemove', this.mouseHandler);
    window.addEventListener('keydown', this.keyHandler);
  }

  stop() {
    this.isRunning = false;
    window.removeEventListener('mousemove', this.mouseHandler);
    window.removeEventListener('keydown', this.keyHandler);
  }

  getMetrics() {
    const timeToSubmit = Date.now() - this.startTime;
    
    // Calculate variance of mouse movements
    let variance = 0;
    if (this.mouseMoves.length > 1) {
      const mean = this.mouseMoves.reduce((a, b) => a + b, 0) / this.mouseMoves.length;
      const sumSq = this.mouseMoves.reduce((a, b) => a + Math.pow(b - mean, 2), 0);
      variance = sumSq / this.mouseMoves.length;
    }

    // Normalizing variance somewhat for the payload
    const mouseVelocityVariance = Math.min(1000, variance);

    // If mouse moves are suspiciously zero but time is long -> possibly a bot
    const botProbability = (this.mouseMoves.length === 0 && timeToSubmit < 1000) ? 0.95 : 
                           (timeToSubmit < 500) ? 0.85 : 0.05;

    return {
      timeToSubmit,
      mouseVelocityVariance,
      backspaceCount: this.backspaceCount,
      botProbability
    };
  }
}

export const biometrics = new BiometricsTracker();
