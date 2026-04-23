/**
 * color-diff: CIEDE2000 color difference library.
 *
 * Computes the perceptual color difference between two colors using the
 * CIEDE2000 algorithm (Sharma, Wu & Dalal, 2005). Accepts colors in any of
 * the following formats: hex, RGB, HSL, HSV, OKLCH, or CSS color names.
 *
 * @module color-diff
 *
 * @example <caption>Basic usage</caption>
 * import { colorDifference } from 'color-diff';
 *
 * colorDifference('#FF0000', '#0000FF');  // => ~86.61
 * colorDifference('red', 'blue');          // => ~86.61
 *
 * @example <caption>Mixed formats</caption>
 * colorDifference('rgb(255, 0, 0)', 'hsl(240, 100%, 50%)');  // => ~86.61
 *
 * @example <caption>With explicit format</caption>
 * colorDifference('FF0000', '0000FF', { format: 'hex' });    // => ~86.61
 */

import { ciede2000 } from './ciede2000.js';
import { parseColor as _parseColor } from './parse.js';
import { rgbToLab } from './convert.js';

/**
 * Computes the CIEDE2000 perceptual color difference (ΔE₀₀) between two colors.
 *
 * Colors can be provided in any combination of supported formats. The result
 * is a scalar value where:
 * - `0` means identical colors
 * - `≤ 1` is a difference imperceptible to the human eye
 * - `1–2` is perceptible on close inspection
 * - `2–10` is clearly perceptible at a glance
 * - `~100` is the maximum difference (e.g. black vs. white)
 *
 * @param {string|Object} color1 - The first color. Accepts any supported format:
 *   hex (`'#FF0000'`), rgb (`'rgb(255,0,0)'`), hsl (`'hsl(0,100%,50%)'`),
 *   hsv (`'hsv(0,100%,100%)'`), oklch (`'oklch(0.628,0.258,29.2)'`),
 *   or a CSS color name (`'red'`). Also accepts plain objects matching any
 *   of these formats (e.g. `{ r: 255, g: 0, b: 0 }`).
 * @param {string|Object} color2 - The second color. Same conventions as `color1`.
 * @param {Object} [options={}] - Optional configuration.
 * @param {'hex'|'rgb'|'hsl'|'hsv'|'oklch'|'name'|'auto'} [options.format] -
 *   Color format for both colors. Defaults to `'auto'` (automatic detection).
 *   Overridden by `options.format1` or `options.format2` for per-color control.
 * @param {'hex'|'rgb'|'hsl'|'hsv'|'oklch'|'name'|'auto'} [options.format1] -
 *   Color format for `color1` only. Takes precedence over `options.format`.
 * @param {'hex'|'rgb'|'hsl'|'hsv'|'oklch'|'name'|'auto'} [options.format2] -
 *   Color format for `color2` only. Takes precedence over `options.format`.
 * @returns {number} The CIEDE2000 ΔE₀₀ value (≥ 0).
 * @throws {TypeError} If either color is null, undefined, or an unsupported type.
 * @throws {Error} If either color cannot be parsed in the specified format.
 *
 * @example
 * colorDifference('#FF0000', '#0000FF');
 * // => 86.61 (approximately)
 *
 * @example
 * colorDifference('red', 'blue', { format: 'name' });
 * // => 86.61 (approximately)
 *
 * @example
 * colorDifference('FF0000', 'hsl(240, 100%, 50%)', {
 *   format1: 'hex',
 *   format2: 'hsl',
 * });
 * // => 86.61 (approximately)
 *
 * @example
 * // Programmatic objects
 * colorDifference({ r: 255, g: 0, b: 0 }, { h: 240, s: 100, l: 50 });
 * // => 86.61 (approximately)
 */
export function colorDifference(color1, color2, options = {}) {
  const fmt1 = options.format1 ?? options.format ?? 'auto';
  const fmt2 = options.format2 ?? options.format ?? 'auto';

  const rgb1 = _parseColor(color1, fmt1);
  const rgb2 = _parseColor(color2, fmt2);

  const lab1 = rgbToLab(rgb1);
  const lab2 = rgbToLab(rgb2);

  return ciede2000(lab1, lab2);
}

/**
 * Parses a color in any supported format and returns sRGB channel values.
 *
 * A convenience re-export of the internal `parseColor` function. Use this
 * when you need the raw `{ r, g, b }` values rather than a delta-E score.
 *
 * @param {string|Object} input - The color to parse.
 * @param {'hex'|'rgb'|'hsl'|'hsv'|'oklch'|'name'|'auto'} [format='auto'] -
 *   The expected color format. Defaults to automatic detection.
 * @returns {{ r: number, g: number, b: number }} Parsed sRGB color, channels 0–255.
 * @throws {TypeError} If `input` is null, undefined, or not a string/object.
 * @throws {Error} If the format cannot be detected or the input is invalid.
 *
 * @example
 * parseColor('#FF0000');                       // => { r: 255, g: 0, b: 0 }
 * parseColor('red');                           // => { r: 255, g: 0, b: 0 }
 * parseColor({ h: 0, s: 100, l: 50 }, 'hsl'); // => { r: 255, g: 0, b: 0 }
 */
export const parseColor = _parseColor;

/**
 * Converts an sRGB color to CIELAB (D65 illuminant).
 *
 * A convenience re-export of the internal `rgbToLab` function. Use this when
 * you need the raw Lab values for further processing.
 *
 * @param {{ r: number, g: number, b: number }} rgb - sRGB color, channels 0–255.
 * @returns {{ l: number, a: number, b: number }} CIELAB color.
 *   `l` is in the range 0–100; `a` and `b` are typically in the range ±128.
 * @throws {RangeError} If any channel value is outside the range 0–255.
 *
 * @example
 * toLab({ r: 255, g: 0, b: 0 });
 * // => { l: 53.23, a: 80.11, b: 67.22 }
 */
export const toLab = rgbToLab;
