// S-147 (Claude, Dec 10, 2026): room noise floor for the mic's end-of-speech check.
// Copy this file exactly into src/lib/noiseFloor.ts. Do not change the numbers.
//
// Why: the end-of-speech check used one fixed loudness line (0.013). A TV or a noisy
// room sits above that line, so the game thought the reader was still talking and
// waited for the 4.2 second cap. This learns the room's steady noise while the warm
// mic is idle between words and raises the line to twice that noise (never lower
// than today's 0.013, never higher than 0.04). In a quiet room the line stays 0.013,
// so nothing changes there. If the noise has not been learned yet, the line is 0.013.

export const NOISE_FLOOR_CONFIG = {
  baseThreshold: 0.013, // today's fixed line; the line never goes below this
  maxThreshold: 0.04, // never above this, so a soft reader in a loud room still starts (or falls back to the 4.2 s cap, as today)
  margin: 2.0, // voice must be about twice the room noise
  riseRate: 0.01, // per mic frame (about 21 ms): the floor climbs slowly, so a short game sound or a cough barely moves it
  fallRate: 0.25, // per mic frame: the floor drops fast when the room gets quiet
  minFrames: 24, // about half a second of idle mic before the learned floor is used
};

export class NoiseFloor {
  private level = 0;
  private frames = 0;

  reset(): void {
    this.level = 0;
    this.frames = 0;
  }

  update(rms: number): void {
    if (!Number.isFinite(rms) || rms < 0) return;
    if (this.frames === 0) {
      this.level = rms;
    } else if (rms > this.level) {
      this.level += (rms - this.level) * NOISE_FLOOR_CONFIG.riseRate;
    } else {
      this.level += (rms - this.level) * NOISE_FLOOR_CONFIG.fallRate;
    }
    this.frames++;
  }

  ready(): boolean {
    return this.frames >= NOISE_FLOOR_CONFIG.minFrames;
  }

  current(): number {
    return this.level;
  }

  voiceThreshold(): number {
    const c = NOISE_FLOOR_CONFIG;
    if (!this.ready()) return c.baseThreshold;
    return Math.min(c.maxThreshold, Math.max(c.baseThreshold, this.level * c.margin));
  }
}
