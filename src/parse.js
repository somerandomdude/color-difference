/**
 * Color format parsing utilities.
 *
 * Provides functions to parse color strings or objects in various formats
 * (hex, RGB, HSL, HSV, OKLCH, CSS color names) into a common sRGB
 * representation: `{ r, g, b }` with integer channel values 0–255.
 *
 * @module parse
 */

import colorNames from 'color-name';
import { hslToRgb, hsvToRgb, oklchToRgb } from './convert.js';

// ---------------------------------------------------------------------------
// Private helpers
// ---------------------------------------------------------------------------

/**
 * Computes the Levenshtein edit distance between two strings.
 * Used to suggest corrections for misspelled color names.
 * Only practical for short strings (< ~50 chars), which all CSS color
 * names are.
 *
 * @param {string} a - First string.
 * @param {string} b - Second string.
 * @returns {number} The minimum number of single-character edits.
 */
function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  // dp[i][j] = edit distance between a[0..i] and b[0..j]
  const dp = Array.from({ length: m + 1 }, (_, i) => {
    const row = new Array(n + 1);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
}

/**
 * Finds the closest CSS color name to the given string.
 * Returns `null` when the closest match is more than 3 edits away
 * (to prevent misleading suggestions for completely unrelated strings).
 *
 * @param {string} name - The candidate string (already lowercased).
 * @returns {string|null} The closest valid color name, or null.
 */
function findClosestName(name) {
  const names = Object.keys(colorNames);
  let bestName = null;
  let bestDist = Infinity;
  for (const candidate of names) {
    const d = levenshtein(name, candidate);
    if (d < bestDist) {
      bestDist = d;
      bestName = candidate;
    }
  }
  return bestDist <= 3 ? bestName : null;
}

/**
 * Validates that a numeric value is within a given range, throwing a
 * descriptive RangeError if not.
 *
 * @param {number} val - The value to check.
 * @param {number} min - Inclusive lower bound.
 * @param {number} max - Inclusive upper bound.
 * @param {string} label - Human-readable label for the value (e.g. "HSL hue").
 * @throws {RangeError} If the value is outside [min, max].
 */
function assertRange(val, min, max, label) {
  if (val < min || val > max) {
    throw new RangeError(
      `${label} must be in range ${min}–${max}. Got: ${val}`
    );
  }
}

// ---------------------------------------------------------------------------
// Individual format parsers
// ---------------------------------------------------------------------------

/**
 * Parses a hex color string to sRGB.
 *
 * Accepts the following forms (case-insensitive):
 * - `#RGB`    → each hex digit is expanded (e.g. `#F00` → `#FF0000`)
 * - `#RRGGBB`
 * - `RGB`     (without the `#` prefix)
 * - `RRGGBB`  (without the `#` prefix)
 *
 * @param {string} input - The hex color string.
 * @returns {{ r: number, g: number, b: number }} Parsed sRGB color, channels 0–255.
 * @throws {Error} If the input is not a valid hex color string.
 *
 * @example
 * parseHex('#FF0000');  // => { r: 255, g: 0, b: 0 }
 * parseHex('#F00');     // => { r: 255, g: 0, b: 0 }
 * parseHex('FF0000');   // => { r: 255, g: 0, b: 0 }
 */
export function parseHex(input) {
  if (typeof input !== 'string') {
    throw new TypeError(`Expected a string for hex format, got ${typeof input}.`);
  }
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(cleaned)) {
    return {
      r: parseInt(cleaned[0] + cleaned[0], 16),
      g: parseInt(cleaned[1] + cleaned[1], 16),
      b: parseInt(cleaned[2] + cleaned[2], 16),
    };
  }
  if (/^[0-9a-f]{6}$/i.test(cleaned)) {
    return {
      r: parseInt(cleaned.slice(0, 2), 16),
      g: parseInt(cleaned.slice(2, 4), 16),
      b: parseInt(cleaned.slice(4, 6), 16),
    };
  }
  throw new Error(
    `Invalid hex color '${input}'. ` +
    `Expected '#RGB', '#RRGGBB', or 'RRGGBB' with hexadecimal digits (0-9, a-f).`
  );
}

/**
 * Parses an RGB color string or object to sRGB.
 *
 * Accepts the following forms:
 * - `rgb(R, G, B)` — CSS functional notation (spaces optional)
 * - `R,G,B`        — bare comma-separated integers
 * - `{ r, g, b }` — plain object with numeric channel values
 *
 * All channel values must be integers in the range 0–255.
 *
 * @param {string|{ r: number, g: number, b: number }} input - The RGB color.
 * @returns {{ r: number, g: number, b: number }} Parsed sRGB color, channels 0–255.
 * @throws {TypeError} If the input type is not string or object.
 * @throws {Error} If the string does not match an expected RGB pattern.
 * @throws {RangeError} If any channel value is outside the range 0–255.
 *
 * @example
 * parseRgb('rgb(255, 0, 0)');       // => { r: 255, g: 0, b: 0 }
 * parseRgb('255,0,0');              // => { r: 255, g: 0, b: 0 }
 * parseRgb({ r: 255, g: 0, b: 0 }); // => { r: 255, g: 0, b: 0 }
 */
export function parseRgb(input) {
  let r, g, b;
  const original = input;

  if (input !== null && typeof input === 'object') {
    ({ r, g, b } = input);
  } else if (typeof input === 'string') {
    const str = input.trim();
    // Match rgb(R, G, B) or rgb(R G B) — also tolerates missing spaces
    const funcMatch = str.match(/^rgb\(\s*(\d+)\s*[, ]\s*(\d+)\s*[, ]\s*(\d+)\s*\)$/i);
    if (funcMatch) {
      [, r, g, b] = funcMatch.map(Number);
    } else {
      // Match bare R,G,B (no percent signs)
      const bareMatch = str.match(/^(\d+)\s*,\s*(\d+)\s*,\s*(\d+)$/);
      if (bareMatch) {
        [, r, g, b] = bareMatch.map(Number);
      } else {
        throw new Error(
          `Invalid RGB color '${input}'. ` +
          `Expected 'rgb(R, G, B)' or 'R,G,B' with integer values 0–255.`
        );
      }
    }
  } else {
    throw new TypeError(
      `Expected a string or object for RGB format, got ${typeof input}.`
    );
  }

  for (const [channel, val] of [['r', r], ['g', g], ['b', b]]) {
    if (typeof val !== 'number' || isNaN(val)) {
      throw new TypeError(`RGB channel '${channel}' must be a number. Received: ${JSON.stringify(original)}`);
    }
    if (val < 0 || val > 255) {
      throw new RangeError(
        `RGB values must be in range 0–255. Got ${channel}=${val}. Received: ${JSON.stringify(original)}`
      );
    }
  }

  return { r: Math.round(r), g: Math.round(g), b: Math.round(b) };
}

/**
 * Parses an HSL color string or object to sRGB.
 *
 * Accepts the following forms:
 * - `hsl(H, S%, L%)` — CSS functional notation (spaces optional)
 * - `H,S%,L%`        — bare comma-separated values with `%` signs
 * - `{ h, s, l }`    — plain object; `s` and `l` are percentages (0–100)
 *
 * @param {string|{ h: number, s: number, l: number }} input - The HSL color.
 *   `h`: hue 0–360, `s`: saturation 0–100, `l`: lightness 0–100.
 * @returns {{ r: number, g: number, b: number }} Parsed sRGB color, channels 0–255.
 * @throws {TypeError} If the input type is not string or object.
 * @throws {Error} If the string does not match an expected HSL pattern.
 * @throws {RangeError} If any value is outside its valid range.
 *
 * @example
 * parseHsl('hsl(0, 100%, 50%)');     // => { r: 255, g: 0, b: 0 }
 * parseHsl('0,100%,50%');            // => { r: 255, g: 0, b: 0 }
 * parseHsl({ h: 0, s: 100, l: 50 }); // => { r: 255, g: 0, b: 0 }
 */
export function parseHsl(input) {
  let h, s, l;

  if (input !== null && typeof input === 'object') {
    ({ h, s, l } = input);
  } else if (typeof input === 'string') {
    const str = input.trim();
    // Match hsl(H, S%, L%) — tolerates spaces, comma or space separator
    const funcMatch = str.match(
      /^hsl\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)%\s*[, ]\s*(\d+(?:\.\d+)?)%\s*\)$/i
    );
    if (funcMatch) {
      [, h, s, l] = funcMatch.map(Number);
    } else {
      // Match bare H,S%,L%
      const bareMatch = str.match(/^(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%$/);
      if (bareMatch) {
        [, h, s, l] = bareMatch.map(Number);
      } else {
        throw new Error(
          `Invalid HSL color '${input}'. ` +
          `Expected 'hsl(H, S%, L%)' or 'H,S%,L%' where H is 0–360 and S/L are percentages.`
        );
      }
    }
  } else {
    throw new TypeError(
      `Expected a string or object for HSL format, got ${typeof input}.`
    );
  }

  assertRange(h, 0, 360, 'HSL hue');
  assertRange(s, 0, 100, 'HSL saturation');
  assertRange(l, 0, 100, 'HSL lightness');

  return hslToRgb({ h, s, l });
}

/**
 * Parses an HSV (also known as HSB) color string or object to sRGB.
 *
 * Accepts the following forms:
 * - `hsv(H, S%, V%)` — functional notation (spaces optional)
 * - `H,S%,V%`        — bare comma-separated values with `%` signs
 * - `{ h, s, v }`    — plain object; `s` and `v` are percentages (0–100)
 *
 * @param {string|{ h: number, s: number, v: number }} input - The HSV color.
 *   `h`: hue 0–360, `s`: saturation 0–100, `v`: value (brightness) 0–100.
 * @returns {{ r: number, g: number, b: number }} Parsed sRGB color, channels 0–255.
 * @throws {TypeError} If the input type is not string or object.
 * @throws {Error} If the string does not match an expected HSV pattern.
 * @throws {RangeError} If any value is outside its valid range.
 *
 * @example
 * parseHsv('hsv(0, 100%, 100%)');     // => { r: 255, g: 0, b: 0 }
 * parseHsv('0,100%,100%');            // => { r: 255, g: 0, b: 0 }
 * parseHsv({ h: 0, s: 100, v: 100 }); // => { r: 255, g: 0, b: 0 }
 */
export function parseHsv(input) {
  let h, s, v;

  if (input !== null && typeof input === 'object') {
    ({ h, s, v } = input);
  } else if (typeof input === 'string') {
    const str = input.trim();
    // Match hsv(H, S%, V%) or hsb(H, S%, V%)
    const funcMatch = str.match(
      /^hs[vb]\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)%\s*[, ]\s*(\d+(?:\.\d+)?)%\s*\)$/i
    );
    if (funcMatch) {
      [, h, s, v] = funcMatch.map(Number);
    } else {
      // Match bare H,S%,V%
      const bareMatch = str.match(/^(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%$/);
      if (bareMatch) {
        [, h, s, v] = bareMatch.map(Number);
      } else {
        throw new Error(
          `Invalid HSV color '${input}'. ` +
          `Expected 'hsv(H, S%, V%)' or 'H,S%,V%' where H is 0–360 and S/V are percentages.`
        );
      }
    }
  } else {
    throw new TypeError(
      `Expected a string or object for HSV format, got ${typeof input}.`
    );
  }

  assertRange(h, 0, 360, 'HSV hue');
  assertRange(s, 0, 100, 'HSV saturation');
  assertRange(v, 0, 100, 'HSV value');

  return hsvToRgb({ h, s, v });
}

/**
 * Parses an OKLCH color string or object to sRGB.
 *
 * Accepts the following forms:
 * - `oklch(L, C, H)` — CSS Color Level 4 functional notation
 * - `L,C,H`          — bare comma-separated values (no `%`)
 * - `{ l, c, h }`    — plain object
 *
 * Out-of-gamut colours (OKLCH values that map outside sRGB) are clamped to
 * the range 0–255 per channel. This matches CSS color-mix behaviour.
 *
 * @param {string|{ l: number, c: number, h: number }} input - The OKLCH color.
 *   `l`: perceptual lightness 0–1, `c`: chroma (typically 0–0.4), `h`: hue 0–360.
 * @returns {{ r: number, g: number, b: number }} Clamped sRGB color, channels 0–255.
 * @throws {TypeError} If the input type is not string or object.
 * @throws {Error} If the string does not match an expected OKLCH pattern.
 * @throws {RangeError} If `l` is outside the range 0–1.
 *
 * @example
 * parseOklch('oklch(0.628, 0.258, 29.2)');    // => approx { r: 255, g: 0, b: 0 }
 * parseOklch('0.628,0.258,29.2');              // => approx { r: 255, g: 0, b: 0 }
 * parseOklch({ l: 0.628, c: 0.258, h: 29.2 }); // => approx { r: 255, g: 0, b: 0 }
 */
export function parseOklch(input) {
  let l, c, h;

  if (input !== null && typeof input === 'object') {
    ({ l, c, h } = input);
  } else if (typeof input === 'string') {
    const str = input.trim();
    // Match oklch(L, C, H) — values can be decimal
    const funcMatch = str.match(
      /^oklch\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*\)$/i
    );
    if (funcMatch) {
      [, l, c, h] = funcMatch.map(Number);
    } else {
      // Match bare L,C,H
      const bareMatch = str.match(
        /^(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)$/
      );
      if (bareMatch) {
        [, l, c, h] = bareMatch.map(Number);
      } else {
        throw new Error(
          `Invalid OKLCH color '${input}'. ` +
          `Expected 'oklch(L, C, H)' or 'L,C,H' where L is 0–1, C is chroma, and H is 0–360.`
        );
      }
    }
  } else {
    throw new TypeError(
      `Expected a string or object for OKLCH format, got ${typeof input}.`
    );
  }

  assertRange(l, 0, 1, 'OKLCH lightness');

  return oklchToRgb({ l, c, h });
}

/**
 * Parses a CSS/HTML color name to sRGB using the `color-name` package.
 *
 * Matching is case-insensitive. When the name is not recognised, a
 * Levenshtein-based suggestion is included in the error message to help
 * correct common typos.
 *
 * @param {string} input - A CSS color name, e.g. `'red'`, `'cornflowerblue'`.
 * @returns {{ r: number, g: number, b: number }} Parsed sRGB color, channels 0–255.
 * @throws {TypeError} If the input is not a string.
 * @throws {Error} If the name is not a recognised CSS color name.
 *
 * @example
 * parseName('red');            // => { r: 255, g: 0, b: 0 }
 * parseName('RED');            // => { r: 255, g: 0, b: 0 }
 * parseName('cornflowerblue'); // => { r: 100, g: 149, b: 237 }
 */
export function parseName(input) {
  if (typeof input !== 'string') {
    throw new TypeError(`Expected a string for color name format, got ${typeof input}.`);
  }
  const key = input.trim().toLowerCase();
  const rgb = colorNames[key];
  if (!rgb) {
    const closest = findClosestName(key);
    const suggestion = closest ? ` Did you mean '${closest}'?` : '';
    throw new Error(
      `Unknown color name '${input}'.${suggestion} ` +
      `See https://www.w3.org/TR/css-color-3/#svg-color for valid names.`
    );
  }
  const [r, g, b] = rgb;
  return { r, g, b };
}

// ---------------------------------------------------------------------------
// Format detection
// ---------------------------------------------------------------------------

/**
 * Detects the color format of the given input without parsing it.
 *
 * Detection order (to resolve ambiguity):
 * 1. Object keys (`{r,g,b}` → `'rgb'`, `{h,s,l}` → `'hsl'`,
 *    `{h,s,v}` → `'hsv'`, `{l,c,h}` → `'oklch'`)
 * 2. Hex pattern (`#RGB`, `#RRGGBB`, `RGB`, `RRGGBB`)
 * 3. `oklch(` prefix
 * 4. `hsl(` prefix
 * 5. `hsv(` or `hsb(` prefix
 * 6. `rgb(` prefix
 * 7. Bare comma-separated string with `%` (HSL/HSV bare format)
 * 8. Bare comma-separated numbers without `%` (RGB bare format)
 * 9. CSS color name lookup
 *
 * @param {string|Object} input - The color value to inspect.
 * @returns {'hex'|'rgb'|'hsl'|'hsv'|'oklch'|'name'} The detected format.
 * @throws {TypeError} If the input is null, undefined, or not a string/object.
 * @throws {Error} If the format cannot be determined from the input.
 *
 * @example
 * detectFormat('#FF0000');          // => 'hex'
 * detectFormat('rgb(255, 0, 0)');   // => 'rgb'
 * detectFormat('red');              // => 'name'
 * detectFormat({ h: 0, s: 100, l: 50 }); // => 'hsl'
 */
export function detectFormat(input) {
  if (input === null || input === undefined) {
    throw new TypeError(`Expected a string or object, got ${input}.`);
  }

  // 1. Object: detect by key set
  if (typeof input === 'object') {
    const keys = Object.keys(input).sort().join(',');
    if (keys === 'b,g,r') return 'rgb';
    if (keys === 'h,l,s') return 'hsl';
    if (keys === 'h,s,v') return 'hsv';
    if (keys === 'c,h,l') return 'oklch';
    throw new Error(
      `Cannot detect color format from object ${JSON.stringify(input)}. ` +
      `Expected keys {r,g,b}, {h,s,l}, {h,s,v}, or {l,c,h}.`
    );
  }

  if (typeof input !== 'string') {
    throw new TypeError(`Expected a string or object, got ${typeof input}.`);
  }

  const str = input.trim().toLowerCase();

  // 2. Hex pattern
  if (/^#?[0-9a-f]{3}$/.test(str) || /^#?[0-9a-f]{6}$/.test(str)) {
    return 'hex';
  }

  // 3–6. Functional notation by prefix
  if (str.startsWith('oklch(')) return 'oklch';
  if (str.startsWith('hsl('))   return 'hsl';
  if (str.startsWith('hsv(') || str.startsWith('hsb(')) return 'hsv';
  if (str.startsWith('rgb('))   return 'rgb';

  // 7. Bare comma-separated values with % signs → HSL or HSV
  if (str.includes('%')) {
    // Both use H,S%,?% — we can't tell apart, default to HSL
    if (/^\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?%\s*,\s*\d+(?:\.\d+)?%$/.test(str)) {
      return 'hsl';
    }
    throw new Error(
      `Cannot detect color format for '${input}'. ` +
      `Supported formats: hex, rgb, hsl, hsv, oklch, name.`
    );
  }

  // 8. Bare comma-separated numbers (no %) → RGB
  if (/^\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?$/.test(str)) {
    return 'rgb';
  }

  // 9. CSS color name lookup
  if (colorNames[str]) {
    return 'name';
  }

  throw new Error(
    `Cannot detect color format for '${input}'. ` +
    `Supported formats: hex (#FF0000, #F00), rgb (rgb(255,0,0) or 255,0,0), ` +
    `hsl (hsl(0,100%,50%)), hsv (hsv(0,100%,100%)), ` +
    `oklch (oklch(0.628,0.258,29.2)), name (red, blue, coral).`
  );
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

/**
 * Parses a color in any supported format and returns sRGB channel values.
 *
 * This is the primary entry point for all color parsing. Accepts string or
 * object inputs in any of the supported formats and normalises them to
 * `{ r, g, b }` with integer values 0–255.
 *
 * Supported formats:
 * - `'hex'`   — `#FF0000`, `#F00`, `FF0000`
 * - `'rgb'`   — `rgb(255, 0, 0)`, `255,0,0`, `{ r, g, b }`
 * - `'hsl'`   — `hsl(0, 100%, 50%)`, `0,100%,50%`, `{ h, s, l }`
 * - `'hsv'`   — `hsv(0, 100%, 100%)`, `0,100%,100%`, `{ h, s, v }`
 * - `'oklch'` — `oklch(0.628, 0.258, 29.2)`, `0.628,0.258,29.2`, `{ l, c, h }`
 * - `'name'`  — `red`, `coral`, `rebeccapurple`
 * - `'auto'`  — detect format automatically (default)
 *
 * @param {string|Object} input - The color to parse.
 * @param {'hex'|'rgb'|'hsl'|'hsv'|'oklch'|'name'|'auto'} [format='auto'] -
 *   The expected format. Use `'auto'` to detect automatically.
 * @returns {{ r: number, g: number, b: number }} Parsed sRGB color, channels 0–255.
 * @throws {TypeError} If `input` is null, undefined, or not a string/object.
 * @throws {Error} If the format cannot be detected or the input does not match
 *   the expected format.
 *
 * @example
 * parseColor('#FF0000');                       // => { r: 255, g: 0, b: 0 }
 * parseColor('red');                           // => { r: 255, g: 0, b: 0 }
 * parseColor('rgb(255, 0, 0)', 'rgb');         // => { r: 255, g: 0, b: 0 }
 * parseColor({ h: 0, s: 100, l: 50 }, 'hsl'); // => { r: 255, g: 0, b: 0 }
 * parseColor({ l: 0.628, c: 0.258, h: 29.2 }, 'oklch'); // => approx { r: 255, g: 0, b: 0 }
 */
export function parseColor(input, format = 'auto') {
  if (input === null || input === undefined) {
    throw new TypeError(
      `Expected a string or object color value, got ${input}. ` +
      `Provide a hex string ('#FF0000'), color name ('red'), or formatted string/object.`
    );
  }
  if (typeof input !== 'string' && typeof input !== 'object') {
    throw new TypeError(
      `Expected a string or object, got ${typeof input}. ` +
      `Provide a hex string ('#FF0000'), color name ('red'), or formatted string/object.`
    );
  }

  const fmt = format === 'auto' ? detectFormat(input) : format;

  switch (fmt) {
    case 'hex':   return parseHex(input);
    case 'rgb':   return parseRgb(input);
    case 'hsl':   return parseHsl(input);
    case 'hsv':   return parseHsv(input);
    case 'oklch': return parseOklch(input);
    case 'name':  return parseName(input);
    default:
      throw new Error(
        `Unknown format '${format}'. ` +
        `Valid formats are: hex, rgb, hsl, hsv, oklch, name, auto.`
      );
  }
}
