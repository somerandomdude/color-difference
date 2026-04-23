import { describe, it, expect } from 'vitest';
import {
  parseHex,
  parseRgb,
  parseHsl,
  parseHsv,
  parseOklch,
  parseName,
  detectFormat,
  parseColor,
} from '../src/parse.js';

// ---------------------------------------------------------------------------
// parseHex
// ---------------------------------------------------------------------------

describe('parseHex', () => {
  it('parses 6-digit hex with #', () => {
    expect(parseHex('#FF0000')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses 3-digit hex with #', () => {
    expect(parseHex('#F00')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses 6-digit hex without #', () => {
    expect(parseHex('FF0000')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses 3-digit hex without #', () => {
    expect(parseHex('F00')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('is case-insensitive', () => {
    expect(parseHex('#ff0000')).toEqual({ r: 255, g: 0, b: 0 });
    expect(parseHex('#FF0000')).toEqual({ r: 255, g: 0, b: 0 });
    expect(parseHex('#fF0000')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses black (#000000)', () => {
    expect(parseHex('#000000')).toEqual({ r: 0, g: 0, b: 0 });
    expect(parseHex('#000')).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('parses white (#ffffff)', () => {
    expect(parseHex('#ffffff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHex('#fff')).toEqual({ r: 255, g: 255, b: 255 });
  });

  it('parses blue (#0000FF)', () => {
    expect(parseHex('#0000FF')).toEqual({ r: 0, g: 0, b: 255 });
  });

  it('correctly expands 3-digit shorthand (#ABC → #AABBCC)', () => {
    expect(parseHex('#ABC')).toEqual({ r: 170, g: 187, b: 204 });
  });

  it('throws Error for invalid hex characters', () => {
    expect(() => parseHex('#ZZZZZZ')).toThrow(Error);
    expect(() => parseHex('#ZZZZZZ')).toThrow(/Invalid hex color/);
  });

  it('throws Error for 5-digit hex', () => {
    expect(() => parseHex('#FFFFF')).toThrow(/Invalid hex color/);
  });

  it('throws Error for empty string', () => {
    expect(() => parseHex('')).toThrow(Error);
  });

  it('throws Error for just a hash', () => {
    expect(() => parseHex('#')).toThrow(/Invalid hex color/);
  });

  it('throws TypeError for non-string input', () => {
    expect(() => parseHex(255)).toThrow(TypeError);
  });

  it('error message includes the expected format', () => {
    try {
      parseHex('#XYZ');
    } catch (err) {
      expect(err.message).toMatch(/#RRGGBB/);
    }
  });
});

// ---------------------------------------------------------------------------
// parseRgb
// ---------------------------------------------------------------------------

describe('parseRgb', () => {
  it('parses rgb() function string', () => {
    expect(parseRgb('rgb(255, 0, 0)')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses rgb() without spaces', () => {
    expect(parseRgb('rgb(255,0,0)')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses bare R,G,B string', () => {
    expect(parseRgb('255,0,0')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses object { r, g, b }', () => {
    expect(parseRgb({ r: 255, g: 0, b: 0 })).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('handles all-zero values', () => {
    expect(parseRgb('rgb(0, 0, 0)')).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('handles max values', () => {
    expect(parseRgb('rgb(255, 255, 255)')).toEqual({ r: 255, g: 255, b: 255 });
  });

  it('parses mid-range values', () => {
    expect(parseRgb({ r: 100, g: 150, b: 200 })).toEqual({ r: 100, g: 150, b: 200 });
  });

  it('throws RangeError for r > 255', () => {
    expect(() => parseRgb('rgb(300, 0, 0)')).toThrow(RangeError);
    expect(() => parseRgb('rgb(300, 0, 0)')).toThrow(/0–255/);
    expect(() => parseRgb('rgb(300, 0, 0)')).toThrow(/r=300/);
  });

  it('throws RangeError for negative values', () => {
    expect(() => parseRgb({ r: -1, g: 0, b: 0 })).toThrow(RangeError);
  });

  it('throws RangeError for b > 255', () => {
    expect(() => parseRgb({ r: 0, g: 0, b: 256 })).toThrow(RangeError);
  });

  it('throws Error for an invalid format string', () => {
    expect(() => parseRgb('255 0 0')).toThrow(Error);
  });

  it('throws TypeError for number input', () => {
    expect(() => parseRgb(255)).toThrow(TypeError);
  });

  it('throws TypeError when object has non-numeric channel', () => {
    expect(() => parseRgb({ r: 'red', g: 0, b: 0 })).toThrow(TypeError);
    expect(() => parseRgb({ r: 'red', g: 0, b: 0 })).toThrow(/must be a number/);
  });

  it('error message includes the received value', () => {
    try {
      parseRgb({ r: 300, g: 0, b: 0 });
    } catch (err) {
      expect(err.message).toMatch(/r=300/);
    }
  });
});

// ---------------------------------------------------------------------------
// parseHsl
// ---------------------------------------------------------------------------

describe('parseHsl', () => {
  it('parses hsl() function string', () => {
    expect(parseHsl('hsl(0, 100%, 50%)')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses hsl() without spaces', () => {
    expect(parseHsl('hsl(0,100%,50%)')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses bare H,S%,L% string', () => {
    expect(parseHsl('0,100%,50%')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses object { h, s, l }', () => {
    expect(parseHsl({ h: 0, s: 100, l: 50 })).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses green (120°)', () => {
    expect(parseHsl({ h: 120, s: 100, l: 50 })).toEqual({ r: 0, g: 255, b: 0 });
  });

  it('parses blue (240°)', () => {
    expect(parseHsl({ h: 240, s: 100, l: 50 })).toEqual({ r: 0, g: 0, b: 255 });
  });

  it('parses achromatic (s=0)', () => {
    expect(parseHsl({ h: 0, s: 0, l: 50 })).toEqual({ r: 128, g: 128, b: 128 });
  });

  it('throws RangeError for h > 360', () => {
    expect(() => parseHsl({ h: 400, s: 100, l: 50 })).toThrow(RangeError);
    expect(() => parseHsl({ h: 400, s: 100, l: 50 })).toThrow(/HSL hue/);
  });

  it('throws RangeError for negative hue', () => {
    expect(() => parseHsl({ h: -1, s: 100, l: 50 })).toThrow(RangeError);
  });

  it('throws RangeError for s > 100', () => {
    expect(() => parseHsl({ h: 0, s: 110, l: 50 })).toThrow(RangeError);
    expect(() => parseHsl({ h: 0, s: 110, l: 50 })).toThrow(/HSL saturation/);
  });

  it('throws RangeError for l > 100', () => {
    expect(() => parseHsl({ h: 0, s: 100, l: 110 })).toThrow(RangeError);
    expect(() => parseHsl({ h: 0, s: 100, l: 110 })).toThrow(/HSL lightness/);
  });

  it('throws Error for invalid format string', () => {
    expect(() => parseHsl('0 100 50')).toThrow(Error);
  });

  it('throws TypeError for number input', () => {
    expect(() => parseHsl(0)).toThrow(TypeError);
  });
});

// ---------------------------------------------------------------------------
// parseHsv
// ---------------------------------------------------------------------------

describe('parseHsv', () => {
  it('parses hsv() function string', () => {
    expect(parseHsv('hsv(0, 100%, 100%)')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses hsv() without spaces', () => {
    expect(parseHsv('hsv(0,100%,100%)')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses hsb() as alias for hsv()', () => {
    expect(parseHsv('hsb(0, 100%, 100%)')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses bare H,S%,V% string', () => {
    expect(parseHsv('0,100%,100%')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses object { h, s, v }', () => {
    expect(parseHsv({ h: 0, s: 100, v: 100 })).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses black (v=0)', () => {
    expect(parseHsv({ h: 0, s: 0, v: 0 })).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('throws RangeError for h > 360', () => {
    expect(() => parseHsv({ h: 400, s: 100, v: 100 })).toThrow(RangeError);
    expect(() => parseHsv({ h: 400, s: 100, v: 100 })).toThrow(/HSV hue/);
  });

  it('throws RangeError for s > 100', () => {
    expect(() => parseHsv({ h: 0, s: 110, v: 100 })).toThrow(RangeError);
    expect(() => parseHsv({ h: 0, s: 110, v: 100 })).toThrow(/HSV saturation/);
  });

  it('throws RangeError for v > 100', () => {
    expect(() => parseHsv({ h: 0, s: 100, v: 110 })).toThrow(RangeError);
    expect(() => parseHsv({ h: 0, s: 100, v: 110 })).toThrow(/HSV value/);
  });

  it('throws TypeError for number input', () => {
    expect(() => parseHsv(0)).toThrow(TypeError);
  });

  it('throws Error for invalid HSV string (has % but wrong shape)', () => {
    expect(() => parseHsv('100%,50%')).toThrow(Error);
    expect(() => parseHsv('100%,50%')).toThrow(/Invalid HSV color/);
  });
});

// ---------------------------------------------------------------------------
// parseOklch
// ---------------------------------------------------------------------------

describe('parseOklch', () => {
  it('parses oklch() function string', () => {
    const rgb = parseOklch('oklch(0.628, 0.258, 29.2)');
    // Should be approximately red
    expect(rgb.r).toBeGreaterThan(200);
    expect(rgb.g).toBeLessThan(50);
    expect(rgb.b).toBeLessThan(50);
  });

  it('parses oklch() without spaces', () => {
    const rgb = parseOklch('oklch(0.628,0.258,29.2)');
    expect(rgb.r).toBeGreaterThan(200);
  });

  it('parses bare L,C,H string', () => {
    const rgb = parseOklch('0.628,0.258,29.2');
    expect(rgb.r).toBeGreaterThan(200);
  });

  it('parses object { l, c, h }', () => {
    const rgb = parseOklch({ l: 0, c: 0, h: 0 });
    expect(rgb).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('parses black (l=0, c=0)', () => {
    expect(parseOklch({ l: 0, c: 0, h: 0 })).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('throws RangeError for l > 1', () => {
    expect(() => parseOklch({ l: 1.5, c: 0, h: 0 })).toThrow(RangeError);
    expect(() => parseOklch({ l: 1.5, c: 0, h: 0 })).toThrow(/OKLCH lightness/);
  });

  it('throws RangeError for negative l', () => {
    expect(() => parseOklch({ l: -0.1, c: 0, h: 0 })).toThrow(RangeError);
  });

  it('error message includes expected range', () => {
    try {
      parseOklch({ l: 2, c: 0, h: 0 });
    } catch (err) {
      expect(err.message).toMatch(/0–1/);
    }
  });

  it('throws Error for invalid format string', () => {
    expect(() => parseOklch('not-oklch')).toThrow(Error);
  });

  it('throws TypeError for number input', () => {
    expect(() => parseOklch(0.5)).toThrow(TypeError);
  });
});

// ---------------------------------------------------------------------------
// parseName
// ---------------------------------------------------------------------------

describe('parseName', () => {
  it('parses "red"', () => {
    expect(parseName('red')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('parses "green" (CSS green is #008000)', () => {
    expect(parseName('green')).toEqual({ r: 0, g: 128, b: 0 });
  });

  it('parses "blue"', () => {
    expect(parseName('blue')).toEqual({ r: 0, g: 0, b: 255 });
  });

  it('parses "white"', () => {
    expect(parseName('white')).toEqual({ r: 255, g: 255, b: 255 });
  });

  it('parses "black"', () => {
    expect(parseName('black')).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('parses "cornflowerblue"', () => {
    expect(parseName('cornflowerblue')).toEqual({ r: 100, g: 149, b: 237 });
  });

  it('parses "rebeccapurple"', () => {
    expect(parseName('rebeccapurple')).toEqual({ r: 102, g: 51, b: 153 });
  });

  it('is case-insensitive', () => {
    expect(parseName('RED')).toEqual({ r: 255, g: 0, b: 0 });
    expect(parseName('Red')).toEqual({ r: 255, g: 0, b: 0 });
    expect(parseName('rEd')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('trims whitespace', () => {
    expect(parseName('  red  ')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('suggests correction for "fuschia" → "fuchsia"', () => {
    expect(() => parseName('fuschia')).toThrow(/Did you mean 'fuchsia'/);
  });

  it('suggests correction for "organe" → "orange"', () => {
    expect(() => parseName('organe')).toThrow(/Did you mean 'orange'/);
  });

  it('references the W3C color list in the error message', () => {
    expect(() => parseName('notacolor')).toThrow(/w3\.org/);
  });

  it('throws Error for completely unknown name without close match', () => {
    expect(() => parseName('xyzxyzxyz')).toThrow(Error);
  });

  it('throws TypeError for non-string input', () => {
    expect(() => parseName(42)).toThrow(TypeError);
  });

  it('error includes the unknown name', () => {
    try {
      parseName('notarealcolor');
    } catch (err) {
      expect(err.message).toMatch(/notarealcolor/);
    }
  });
});

// ---------------------------------------------------------------------------
// detectFormat
// ---------------------------------------------------------------------------

describe('detectFormat', () => {
  it('detects 6-digit hex with #', () => {
    expect(detectFormat('#FF0000')).toBe('hex');
  });

  it('detects 3-digit hex with #', () => {
    expect(detectFormat('#F00')).toBe('hex');
  });

  it('detects 6-digit hex without #', () => {
    expect(detectFormat('FF0000')).toBe('hex');
  });

  it('detects rgb() string', () => {
    expect(detectFormat('rgb(255, 0, 0)')).toBe('rgb');
  });

  it('detects bare R,G,B string', () => {
    expect(detectFormat('255,0,0')).toBe('rgb');
  });

  it('detects hsl() string', () => {
    expect(detectFormat('hsl(0, 100%, 50%)')).toBe('hsl');
  });

  it('detects bare H,S%,L% string', () => {
    expect(detectFormat('0,100%,50%')).toBe('hsl');
  });

  it('detects hsv() string', () => {
    expect(detectFormat('hsv(0, 100%, 100%)')).toBe('hsv');
  });

  it('detects hsb() string as hsv', () => {
    expect(detectFormat('hsb(0, 100%, 100%)')).toBe('hsv');
  });

  it('detects oklch() string', () => {
    expect(detectFormat('oklch(0.628, 0.258, 29.2)')).toBe('oklch');
  });

  it('detects color name', () => {
    expect(detectFormat('red')).toBe('name');
    expect(detectFormat('cornflowerblue')).toBe('name');
  });

  it('detects object with r,g,b keys as rgb', () => {
    expect(detectFormat({ r: 255, g: 0, b: 0 })).toBe('rgb');
  });

  it('detects object with h,s,l keys as hsl', () => {
    expect(detectFormat({ h: 0, s: 100, l: 50 })).toBe('hsl');
  });

  it('detects object with h,s,v keys as hsv', () => {
    expect(detectFormat({ h: 0, s: 100, v: 100 })).toBe('hsv');
  });

  it('detects object with l,c,h keys as oklch', () => {
    expect(detectFormat({ l: 0.628, c: 0.258, h: 29.2 })).toBe('oklch');
  });

  it('throws TypeError for null input', () => {
    expect(() => detectFormat(null)).toThrow(TypeError);
  });

  it('throws TypeError for undefined input', () => {
    expect(() => detectFormat(undefined)).toThrow(TypeError);
  });

  it('throws TypeError for number input', () => {
    expect(() => detectFormat(42)).toThrow(TypeError);
  });

  it('throws Error for object with unknown keys', () => {
    expect(() => detectFormat({ x: 1, y: 2 })).toThrow(Error);
  });

  it('throws Error for unrecognised string', () => {
    expect(() => detectFormat('this is not a color')).toThrow(Error);
  });

  it('throws Error for a string with % signs that does not match H,S%,?% pattern', () => {
    // Has a % but is not a valid bare HSL/HSV string
    expect(() => detectFormat('50%')).toThrow(Error);
    expect(() => detectFormat('50%')).toThrow(/Cannot detect color format/);
  });
});

// ---------------------------------------------------------------------------
// parseColor (integration)
// ---------------------------------------------------------------------------

describe('parseColor', () => {
  describe('auto-detection', () => {
    it('auto-detects hex string', () => {
      expect(parseColor('#FF0000')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('auto-detects rgb() string', () => {
      expect(parseColor('rgb(255, 0, 0)')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('auto-detects hsl() string', () => {
      expect(parseColor('hsl(0, 100%, 50%)')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('auto-detects hsv() string', () => {
      expect(parseColor('hsv(0, 100%, 100%)')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('auto-detects oklch() string', () => {
      const rgb = parseColor('oklch(0.628, 0.258, 29.2)');
      expect(rgb.r).toBeGreaterThan(200);
    });

    it('auto-detects color name', () => {
      expect(parseColor('red')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('auto-detects object by keys', () => {
      expect(parseColor({ h: 0, s: 100, l: 50 })).toEqual({ r: 255, g: 0, b: 0 });
    });
  });

  describe('explicit format', () => {
    it('uses hex format when specified', () => {
      expect(parseColor('FF0000', 'hex')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('uses rgb format when specified', () => {
      expect(parseColor('255,0,0', 'rgb')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('uses hsl format when specified', () => {
      expect(parseColor({ h: 0, s: 100, l: 50 }, 'hsl')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('uses hsv format when specified', () => {
      expect(parseColor({ h: 0, s: 100, v: 100 }, 'hsv')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('uses oklch format when specified', () => {
      const rgb = parseColor({ l: 0.628, c: 0.258, h: 29.2 }, 'oklch');
      expect(rgb.r).toBeGreaterThan(200);
    });

    it('uses name format when specified', () => {
      expect(parseColor('red', 'name')).toEqual({ r: 255, g: 0, b: 0 });
    });
  });

  describe('error handling', () => {
    it('throws TypeError for null input', () => {
      expect(() => parseColor(null)).toThrow(TypeError);
    });

    it('throws TypeError for undefined input', () => {
      expect(() => parseColor(undefined)).toThrow(TypeError);
    });

    it('throws TypeError for number input', () => {
      expect(() => parseColor(42)).toThrow(TypeError);
    });

    it('throws Error for unknown format string', () => {
      expect(() => parseColor('red', 'cmyk')).toThrow(/Unknown format/);
    });

    it('throws Error for unrecognised color string', () => {
      expect(() => parseColor('this is not a color')).toThrow(Error);
    });
  });
});
