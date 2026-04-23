import { describe, it, expect } from 'vitest';
import { colorDifference, parseColor, toLab } from '../src/index.js';

// ---------------------------------------------------------------------------
// colorDifference
// ---------------------------------------------------------------------------

describe('colorDifference', () => {
  describe('identity', () => {
    it('returns 0 for the same hex color', () => {
      expect(colorDifference('#FF0000', '#FF0000')).toBeCloseTo(0, 4);
    });

    it('returns 0 for the same color name', () => {
      expect(colorDifference('red', 'red')).toBeCloseTo(0, 4);
    });

    it('returns 0 for the same color in different formats', () => {
      // red in hex vs red as a name
      expect(colorDifference('#FF0000', 'red')).toBeCloseTo(0, 4);
    });

    it('returns 0 for black vs black', () => {
      expect(colorDifference('#000000', '#000000')).toBeCloseTo(0, 4);
    });
  });

  describe('known values', () => {
    it('computes red vs blue at ~52.88', () => {
      expect(colorDifference('#FF0000', '#0000FF')).toBeCloseTo(52.88, 0);
    });

    it('is symmetric (red vs blue == blue vs red)', () => {
      const d1 = colorDifference('#FF0000', '#0000FF');
      const d2 = colorDifference('#0000FF', '#FF0000');
      expect(d1).toBeCloseTo(d2, 4);
    });

    it('computes black vs white at a large difference', () => {
      const d = colorDifference('#000000', '#ffffff');
      expect(d).toBeGreaterThan(50);
    });
  });

  describe('cross-format combinations', () => {
    it('works with hex vs color name', () => {
      expect(colorDifference('#FF0000', 'red')).toBeCloseTo(0, 4);
    });

    it('works with rgb string vs hex', () => {
      expect(colorDifference('rgb(255, 0, 0)', '#FF0000')).toBeCloseTo(0, 4);
    });

    it('works with hsl vs hex', () => {
      expect(colorDifference('hsl(0, 100%, 50%)', '#FF0000')).toBeCloseTo(0, 4);
    });

    it('works with hsv vs hex', () => {
      expect(colorDifference('hsv(0, 100%, 100%)', '#FF0000')).toBeCloseTo(0, 4);
    });

    it('works with oklch vs hex', () => {
      const d = colorDifference('oklch(0.6279554, 0.2576880, 29.2338)', '#FF0000');
      // Small difference expected due to OKLCH→sRGB rounding
      expect(d).toBeLessThan(2);
    });

    it('works with rgb objects', () => {
      expect(colorDifference({ r: 255, g: 0, b: 0 }, { r: 255, g: 0, b: 0 })).toBeCloseTo(0, 4);
    });

    it('works with hsl objects', () => {
      expect(colorDifference({ h: 0, s: 100, l: 50 }, '#FF0000')).toBeCloseTo(0, 4);
    });

    it('works with hsv objects', () => {
      expect(colorDifference({ h: 0, s: 100, v: 100 }, '#FF0000')).toBeCloseTo(0, 4);
    });

    it('works with oklch objects', () => {
      const d = colorDifference({ l: 0, c: 0, h: 0 }, '#000000');
      expect(d).toBeCloseTo(0, 1);
    });
  });

  describe('format options', () => {
    it('applies format option to both colors', () => {
      const d = colorDifference('FF0000', '0000FF', { format: 'hex' });
      expect(d).toBeCloseTo(52.88, 0);
    });

    it('applies format1 to the first color only', () => {
      const d = colorDifference('FF0000', '#0000FF', { format1: 'hex' });
      expect(d).toBeCloseTo(52.88, 0);
    });

    it('applies format2 to the second color only', () => {
      const d = colorDifference('#FF0000', '0000FF', { format2: 'hex' });
      expect(d).toBeCloseTo(52.88, 0);
    });

    it('format1/format2 override the shared format option', () => {
      const d = colorDifference('red', 'blue', {
        format: 'name',
        format1: 'name',
        format2: 'name',
      });
      expect(d).toBeCloseTo(52.88, 0);
    });
  });

  describe('error handling', () => {
    it('throws for invalid color1', () => {
      expect(() => colorDifference('notacolor', 'red')).toThrow();
    });

    it('throws for invalid color2', () => {
      expect(() => colorDifference('red', 'notacolor')).toThrow();
    });

    it('throws TypeError for null color1', () => {
      expect(() => colorDifference(null, 'red')).toThrow(TypeError);
    });

    it('throws TypeError for null color2', () => {
      expect(() => colorDifference('red', null)).toThrow(TypeError);
    });

    it('throws for out-of-range RGB values', () => {
      expect(() => colorDifference('rgb(300, 0, 0)', 'red')).toThrow(RangeError);
    });
  });
});

// ---------------------------------------------------------------------------
// parseColor (re-export)
// ---------------------------------------------------------------------------

describe('parseColor (re-exported)', () => {
  it('parses hex string', () => {
    expect(parseColor('#FF0000')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses color name', () => {
    expect(parseColor('red')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses with explicit format', () => {
    expect(parseColor('FF0000', 'hex')).toEqual({ r: 255, g: 0, b: 0 });
  });
});

// ---------------------------------------------------------------------------
// toLab (re-export)
// ---------------------------------------------------------------------------

describe('toLab (re-exported)', () => {
  it('converts red to CIELAB', () => {
    const lab = toLab({ r: 255, g: 0, b: 0 });
    expect(lab.l).toBeCloseTo(53.23, 1);
    expect(lab.a).toBeCloseTo(80.11, 1);
    expect(lab.b).toBeCloseTo(67.22, 1);
  });

  it('converts black to (0, 0, 0)', () => {
    const lab = toLab({ r: 0, g: 0, b: 0 });
    expect(lab.l).toBeCloseTo(0, 3);
    expect(lab.a).toBeCloseTo(0, 3);
    expect(lab.b).toBeCloseTo(0, 3);
  });

  it('throws RangeError for out-of-range values', () => {
    expect(() => toLab({ r: 300, g: 0, b: 0 })).toThrow(RangeError);
  });
});
