/** Deterministic pseudo-random generator (mulberry32), so mock data is the same on every load. */
export class SeedRandom {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  pick<T>(items: readonly T[]): T {
    const item = items[this.int(0, items.length - 1)];
    if (item === undefined) {
      throw new Error('SeedRandom.pick called with an empty list');
    }
    return item;
  }

  chance(probability: number): boolean {
    return this.next() < probability;
  }

  /** Stable UUID-shaped id. */
  uuid(): string {
    const hex = () => this.int(0, 0xffff).toString(16).padStart(4, '0');
    return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-a${hex().slice(1)}-${hex()}${hex()}${hex()}`;
  }
}

/**
 * "Now" for mock data, rounded down to the hour. The data itself is seeded and stable;
 * only the dates move with the clock, so nothing is ever in the future.
 */
export const MOCK_TODAY = new Date(Math.floor(Date.now() / 3_600_000) * 3_600_000);
export const MOCK_ORG_ID = '7f1c2a90-0d5e-4b7a-9c11-5a3e0f6b2d01';

export function daysAgo(days: number, hours = 0): string {
  return new Date(MOCK_TODAY.getTime() - (days * 24 + hours) * 3_600_000).toISOString();
}

export function daysFromNow(days: number): string {
  return new Date(MOCK_TODAY.getTime() + days * 24 * 3_600_000).toISOString();
}
