import { describe, it, expect } from 'vitest';
import { ciede2000 } from '../src/ciede2000.js';

const TOLERANCE = 4; // decimal places matching Sharma 2005 precision

describe('ciede2000', () => {
  /**
   * Reference pairs from Sharma, Wu & Dalal (2005), Table 1.
   * Format: [lab1, lab2, expectedDeltaE]
   */
  const referencePairs = [
    // Pairs 1–5: test near-neutral hue (blue region) and hue rotation term
    [{ l: 50, a: 2.6772, b: -79.7751 }, { l: 50, a: 0, b: -82.7485 }, 2.0425],
    [{ l: 50, a: 3.1571, b: -77.2803 }, { l: 50, a: 0, b: -82.7485 }, 2.8615],
    [{ l: 50, a: 2.8361, b: -74.0200 }, { l: 50, a: 0, b: -82.7485 }, 3.4412],
    [{ l: 50, a: -1.3802, b: -84.2814 }, { l: 50, a: 0, b: -82.7485 }, 1.0000],
    [{ l: 50, a: -1.1848, b: -84.8006 }, { l: 50, a: 0, b: -82.7485 }, 1.0000],
    // Pair 6: near-neutral hue, small angle difference
    [{ l: 50, a: -0.9009, b: -85.5211 }, { l: 50, a: 0, b: -82.7485 }, 1.0000],
    // Pairs 7–8: symmetry (swapped)
    [{ l: 50, a: 0, b: 0 }, { l: 50, a: -1, b: 2 }, 2.3669],
    [{ l: 50, a: -1, b: 2 }, { l: 50, a: 0, b: 0 }, 2.3669],
    // Pairs 9–10: near-zero chroma, a* axis
    [{ l: 50, a: 2.49, b: -0.001 }, { l: 50, a: -2.49, b: 0.0009 }, 7.1792],
    [{ l: 50, a: 2.49, b: -0.001 }, { l: 50, a: -2.49, b: 0.0011 }, 7.2195],
    // Pairs 11–12: near-zero chroma, b* axis
    [{ l: 50, a: -0.001, b: 2.49 }, { l: 50, a: 0.0009, b: -2.49 }, 4.8045],
    [{ l: 50, a: -0.001, b: 2.49 }, { l: 50, a: 0.0011, b: -2.49 }, 4.7461],
    // Pairs 13–14: achromatic vs chromatic hue difference boundary
    [{ l: 50, a: 2.5, b: 0 }, { l: 50, a: 0, b: -2.5 }, 4.3065],
    [{ l: 50, a: 2.5, b: 0 }, { l: 73, a: 25, b: -18 }, 27.1492],
    // Pairs 15–20: real-world near-equal colours (high precision)
    [{ l: 60.2574, a: -34.0099, b: 36.2677 }, { l: 60.4626, a: -34.1751, b: 39.4387 }, 1.2644],
    [{ l: 63.0109, a: -31.0961, b: -5.8663 }, { l: 62.8187, a: -29.7946, b: -4.0864 }, 1.2630],
    [{ l: 61.2901, a: 3.7196, b: -5.3901 }, { l: 61.4292, a: 2.2480, b: -4.9620 }, 1.8731],
    [{ l: 35.0831, a: -44.1164, b: 3.7933 }, { l: 35.0232, a: -40.0716, b: 1.5901 }, 1.8645],
    [{ l: 22.7233, a: 20.0904, b: -46.6940 }, { l: 23.0331, a: 14.9730, b: -42.5619 }, 2.0373],
    [{ l: 36.4612, a: 47.8580, b: 18.3852 }, { l: 36.2715, a: 50.5065, b: 21.2231 }, 1.4146],
    // Pairs 21–25: test hue-rotation term (blue region, 270° ± 30°)
    [{ l: 90.8027, a: -2.0831, b: 1.4410 }, { l: 91.1528, a: -1.6435, b: 0.0447 }, 1.4441],
    [{ l: 90.9257, a: -0.5406, b: -0.9208 }, { l: 88.6381, a: -0.8985, b: -0.7239 }, 1.5381],
    [{ l: 6.7747, a: -0.2908, b: -2.4247 }, { l: 5.8714, a: -0.0985, b: -2.2286 }, 0.6377],
    [{ l: 2.0776, a: 0.0795, b: -1.1350 }, { l: 0.9033, a: -0.0636, b: -0.5514 }, 0.9082],
  ];

  for (const [lab1, lab2, expected] of referencePairs) {
    it(`returns ${expected} for (L*${lab1.l}, a*${lab1.a}, b*${lab1.b}) vs (L*${lab2.l}, a*${lab2.a}, b*${lab2.b})`, () => {
      expect(ciede2000(lab1, lab2)).toBeCloseTo(expected, TOLERANCE);
    });
  }

  describe('identity', () => {
    it('returns 0 for identical colours (neutral gray)', () => {
      expect(ciede2000({ l: 50, a: 0, b: 0 }, { l: 50, a: 0, b: 0 })).toBe(0);
    });

    it('returns 0 for identical colours (black)', () => {
      expect(ciede2000({ l: 0, a: 0, b: 0 }, { l: 0, a: 0, b: 0 })).toBe(0);
    });

    it('returns 0 for identical colours (white)', () => {
      expect(ciede2000({ l: 100, a: 0, b: 0 }, { l: 100, a: 0, b: 0 })).toBe(0);
    });

    it('returns 0 for identical chromatic colours', () => {
      const lab = { l: 60, a: 30, b: -20 };
      expect(ciede2000(lab, lab)).toBe(0);
    });
  });

  describe('symmetry', () => {
    it('is symmetric for arbitrary colours', () => {
      const lab1 = { l: 40, a: 20, b: -15 };
      const lab2 = { l: 60, a: -10, b: 30 };
      expect(ciede2000(lab1, lab2)).toBeCloseTo(ciede2000(lab2, lab1), 10);
    });

    it('is symmetric near the blue hue-rotation boundary', () => {
      const lab1 = { l: 50, a: 2.6772, b: -79.7751 };
      const lab2 = { l: 50, a: 0, b: -82.7485 };
      expect(ciede2000(lab1, lab2)).toBeCloseTo(ciede2000(lab2, lab1), 10);
    });
  });

  describe('non-negativity', () => {
    it('always returns a non-negative value', () => {
      const pairs = [
        [{ l: 0, a: 0, b: 0 }, { l: 100, a: 0, b: 0 }],
        [{ l: 50, a: 100, b: 0 }, { l: 50, a: -100, b: 0 }],
        [{ l: 50, a: 0, b: 100 }, { l: 50, a: 0, b: -100 }],
      ];
      for (const [l1, l2] of pairs) {
        expect(ciede2000(l1, l2)).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe('error handling', () => {
    it('throws TypeError when lab1 is null', () => {
      expect(() => ciede2000(null, { l: 50, a: 0, b: 0 })).toThrow(TypeError);
    });

    it('throws TypeError when lab1 is a string', () => {
      expect(() => ciede2000('red', { l: 50, a: 0, b: 0 })).toThrow(TypeError);
    });

    it('throws TypeError when lab1 is missing the l field', () => {
      expect(() => ciede2000({ a: 0, b: 0 }, { l: 50, a: 0, b: 0 })).toThrow(TypeError);
    });

    it('throws TypeError when lab2 is null', () => {
      expect(() => ciede2000({ l: 50, a: 0, b: 0 }, null)).toThrow(TypeError);
    });

    it('throws TypeError when lab2 has a non-numeric field', () => {
      expect(() => ciede2000({ l: 50, a: 0, b: 0 }, { l: '50', a: 0, b: 0 })).toThrow(TypeError);
    });

    it('error message includes "l, a, b"', () => {
      expect(() => ciede2000(42, { l: 50, a: 0, b: 0 })).toThrow(/l, a, b/);
    });
  });
});
