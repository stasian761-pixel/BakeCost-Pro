import { describe, expect, it } from 'vitest';
import { generateUUID } from '../uuid';

describe('generateUUID utility (Hermes-safe UUID v4)', () => {
  it('generates a valid RFC4122 v4 UUID format', () => {
    const uuid = generateUUID();
    expect(uuid).toBeDefined();
    expect(typeof uuid).toBe('string');
    // UUID v4 regex format: 8-4-4-4-12 hex chars, version 4, variant 8, 9, a, or b
    const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    expect(uuidV4Regex.test(uuid)).toBe(true);
  });

  it('generates distinct IDs on consecutive calls', () => {
    const set = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const id = generateUUID();
      expect(set.has(id)).toBe(false);
      set.add(id);
    }
    expect(set.size).toBe(100);
  });

  it('safely handles missing globalThis.crypto without throwing', () => {
    const originalCrypto = globalThis.crypto;
    try {
      // @ts-expect-error simulating Hermes without crypto
      delete globalThis.crypto;
      const uuid = generateUUID();
      expect(uuid).toHaveLength(36);
      expect(uuid.charAt(14)).toBe('4');
    } finally {
      globalThis.crypto = originalCrypto;
    }
  });
});
