import { describe, it, expect } from 'vitest';
import { rgbToLab, hslToRgb, hsvToRgb, oklchToRgb } from '../src/convert.js';

// ---------------------------------------------------------------------------
// rgbToLab
// ---------------------------------------------------------------------------

describe('rgbToLab', () => {
  it('converts black to Lab (0, 0, 0)', () => {
    const lab = rgbToLab({ r: 0, g: 0, b: 0 });
    expect(lab.l).toBeCloseTo(0, 3);
    expect(lab.a).toBeCloseTo(0, 3);
    expect(lab.b).toBeCloseTo(0, 3);
  });

  it('converts white to Lab (~100, 0, 0)', () => {
    const lab = rgbToLab({ r: 255, g: 255, b: 255 });
    expect(lab.l).toBeCloseTo(100, 2);
    expect(lab.a).toBeCloseTo(0, 1);
    expect(lab.b).toBeCloseTo(0, 1);
  });

  it('converts pure red to known Lab values (D65)', () => {
    // Reference: IEC 61966-2-1 sRGB → CIE D65
    const lab = rgbToLab({ r: 255, g: 0, b: 0 });
    expect(lab.l).toBeCloseTo(53.23, 1);
    expect(lab.a).toBeCloseTo(80.11, 1);
    expect(lab.b).toBeCloseTo(67.22, 1);
  });

  it('converts pure green to known Lab values (D65)', () => {
    const lab = rgbToLab({ r: 0, g: 255, b: 0 });
    expect(lab.l).toBeCloseTo(87.74, 1);
    expect(lab.a).toBeCloseTo(-86.18, 1);
    expect(lab.b).toBeCloseTo(83.18, 1);
  });

  it('converts pure blue to known Lab values (D65)', () => {
    const lab = rgbToLab({ r: 0, g: 0, b: 255 });
    expect(lab.l).toBeCloseTo(32.30, 1);
    expect(lab.a).toBeCloseTo(79.19, 1);
    expect(lab.b).toBeCloseTo(-107.86, 1);
  });

  it('converts mid-gray to Lab (~53.6, 0, 0)', () => {
    const lab = rgbToLab({ r: 128, g: 128, b: 128 });
    expect(lab.l).toBeCloseTo(53.59, 1);
    expect(lab.a).toBeCloseTo(0, 1);
    expect(lab.b).toBeCloseTo(0, 1);
  });

  it('throws RangeError for r > 255', () => {
    expect(() => rgbToLab({ r: 256, g: 0, b: 0 })).toThrow(RangeError);
    expect(() => rgbToLab({ r: 256, g: 0, b: 0 })).toThrow(/0–255/);
  });

  it('throws RangeError for negative g', () => {
    expect(() => rgbToLab({ r: 0, g: -1, b: 0 })).toThrow(RangeError);
  });

  it('throws RangeError for b > 255', () => {
    expect(() => rgbToLab({ r: 0, g: 0, b: 300 })).toThrow(RangeError);
  });

  it('error message names the offending channel', () => {
    try {
      rgbToLab({ r: 0, g: 999, b: 0 });
    } catch (err) {
      expect(err.message).toMatch(/g=999/);
    }
  });
});

// ---------------------------------------------------------------------------
// hslToRgb
// ---------------------------------------------------------------------------

describe('hslToRgb', () => {
  it('converts red (0°, 100%, 50%)', () => {
    expect(hslToRgb({ h: 0, s: 100, l: 50 })).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('converts green (120°, 100%, 50%)', () => {
    expect(hslToRgb({ h: 120, s: 100, l: 50 })).toEqual({ r: 0, g: 255, b: 0 });
  });

  it('converts blue (240°, 100%, 50%)', () => {
    expect(hslToRgb({ h: 240, s: 100, l: 50 })).toEqual({ r: 0, g: 0, b: 255 });
  });

  it('converts white (0°, 0%, 100%)', () => {
    expect(hslToRgb({ h: 0, s: 0, l: 100 })).toEqual({ r: 255, g: 255, b: 255 });
  });

  it('converts black (0°, 0%, 0%)', () => {
    expect(hslToRgb({ h: 0, s: 0, l: 0 })).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('converts mid-gray (0°, 0%, 50%)', () => {
    expect(hslToRgb({ h: 0, s: 0, l: 50 })).toEqual({ r: 128, g: 128, b: 128 });
  });

  it('converts yellow (60°, 100%, 50%)', () => {
    expect(hslToRgb({ h: 60, s: 100, l: 50 })).toEqual({ r: 255, g: 255, b: 0 });
  });

  it('converts cyan (180°, 100%, 50%)', () => {
    expect(hslToRgb({ h: 180, s: 100, l: 50 })).toEqual({ r: 0, g: 255, b: 255 });
  });

  it('converts magenta (300°, 100%, 50%)', () => {
    expect(hslToRgb({ h: 300, s: 100, l: 50 })).toEqual({ r: 255, g: 0, b: 255 });
  });

  it('converts a non-primary hue (210°, 100%, 50%) — azure', () => {
    const rgb = hslToRgb({ h: 210, s: 100, l: 50 });
    // Azure: #0080FF
    expect(rgb.r).toBe(0);
    expect(rgb.g).toBe(128);
    expect(rgb.b).toBe(255);
  });

  it('handles hue = 360 (same as 0°)', () => {
    // 360 % 60 = 0 → sector 0 → same as red, but with h=360 ÷ 60 = 6 → sector 0 (Math.floor(360/60) % 6 = 0)
    const rgb = hslToRgb({ h: 360, s: 100, l: 50 });
    expect(rgb).toEqual({ r: 255, g: 0, b: 0 });
  });
});

// ---------------------------------------------------------------------------
// hsvToRgb
// ---------------------------------------------------------------------------

describe('hsvToRgb', () => {
  it('converts red (0°, 100%, 100%)', () => {
    expect(hsvToRgb({ h: 0, s: 100, v: 100 })).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('converts green (120°, 100%, 100%)', () => {
    expect(hsvToRgb({ h: 120, s: 100, v: 100 })).toEqual({ r: 0, g: 255, b: 0 });
  });

  it('converts blue (240°, 100%, 100%)', () => {
    expect(hsvToRgb({ h: 240, s: 100, v: 100 })).toEqual({ r: 0, g: 0, b: 255 });
  });

  it('converts black (0°, 0%, 0%)', () => {
    expect(hsvToRgb({ h: 0, s: 0, v: 0 })).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('converts white (0°, 0%, 100%)', () => {
    expect(hsvToRgb({ h: 0, s: 0, v: 100 })).toEqual({ r: 255, g: 255, b: 255 });
  });

  it('converts mid-gray (0°, 0%, 50%)', () => {
    expect(hsvToRgb({ h: 0, s: 0, v: 50 })).toEqual({ r: 128, g: 128, b: 128 });
  });

  it('converts yellow (60°, 100%, 100%)', () => {
    expect(hsvToRgb({ h: 60, s: 100, v: 100 })).toEqual({ r: 255, g: 255, b: 0 });
  });

  it('converts cyan (180°, 100%, 100%)', () => {
    expect(hsvToRgb({ h: 180, s: 100, v: 100 })).toEqual({ r: 0, g: 255, b: 255 });
  });

  it('converts magenta (300°, 100%, 100%)', () => {
    expect(hsvToRgb({ h: 300, s: 100, v: 100 })).toEqual({ r: 255, g: 0, b: 255 });
  });

  it('converts a sector 4 hue (270°, 100%, 100%) — violet', () => {
    const rgb = hsvToRgb({ h: 270, s: 100, v: 100 });
    // HSV 270°,100%,100% = #8000FF
    expect(rgb.r).toBe(128);
    expect(rgb.g).toBe(0);
    expect(rgb.b).toBe(255);
  });
});

// ---------------------------------------------------------------------------
// oklchToRgb
// ---------------------------------------------------------------------------

describe('oklchToRgb', () => {
  it('converts OKLCH black (l=0) to rgb(0,0,0)', () => {
    expect(oklchToRgb({ l: 0, c: 0, h: 0 })).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('converts OKLCH white (l=1, c=0) to ~rgb(255,255,255)', () => {
    const rgb = oklchToRgb({ l: 1, c: 0, h: 0 });
    expect(rgb.r).toBeGreaterThanOrEqual(253);
    expect(rgb.g).toBeGreaterThanOrEqual(253);
    expect(rgb.b).toBeGreaterThanOrEqual(253);
  });

  it('converts OKLCH red (known values) to approximately rgb(255, 0, 0)', () => {
    // CSS color-4 specification reference for sRGB red in OKLCH
    const rgb = oklchToRgb({ l: 0.6279554, c: 0.2576880, h: 29.2338 });
    expect(rgb.r).toBeCloseTo(255, -1);
    expect(rgb.g).toBeCloseTo(0, -1);
    expect(rgb.b).toBeCloseTo(0, -1);
  });

  it('converts OKLCH blue (known values) to approximately rgb(0, 0, 255)', () => {
    // CSS color-4 specification reference for sRGB blue in OKLCH
    const rgb = oklchToRgb({ l: 0.4520, c: 0.3132, h: 264.0520 });
    expect(rgb.r).toBeCloseTo(0, -1);
    expect(rgb.g).toBeCloseTo(0, -1);
    expect(rgb.b).toBeCloseTo(255, -1);
  });

  it('clamps out-of-gamut values to 0–255 (does not return negative values)', () => {
    // Very high chroma that is outside sRGB gamut
    const rgb = oklchToRgb({ l: 0.5, c: 0.4, h: 180 });
    expect(rgb.r).toBeGreaterThanOrEqual(0);
    expect(rgb.g).toBeGreaterThanOrEqual(0);
    expect(rgb.b).toBeGreaterThanOrEqual(0);
    expect(rgb.r).toBeLessThanOrEqual(255);
    expect(rgb.g).toBeLessThanOrEqual(255);
    expect(rgb.b).toBeLessThanOrEqual(255);
  });

  it('clamps out-of-gamut values to 0–255 (does not exceed 255)', () => {
    const rgb = oklchToRgb({ l: 1.0, c: 0.4, h: 0 });
    expect(rgb.r).toBeLessThanOrEqual(255);
    expect(rgb.g).toBeLessThanOrEqual(255);
    expect(rgb.b).toBeLessThanOrEqual(255);
  });

  it('returns integer RGB values', () => {
    const rgb = oklchToRgb({ l: 0.5, c: 0.1, h: 120 });
    expect(Number.isInteger(rgb.r)).toBe(true);
    expect(Number.isInteger(rgb.g)).toBe(true);
    expect(Number.isInteger(rgb.b)).toBe(true);
  });
});
