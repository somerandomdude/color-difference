/**
 * Color space conversion utilities.
 *
 * Provides functions to convert between sRGB, HSL, HSV, OKLCH, XYZ (D65),
 * and CIELAB. All functions that accept or return RGB use integer values
 * in the range 0–255 unless stated otherwise.
 *
 * @module convert
 */

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** D65 reference white point (used by sRGB and CIELAB). */
const D65 = { x: 0.95047, y: 1.0, z: 1.08883 };

// ---------------------------------------------------------------------------
// Private helpers
// ---------------------------------------------------------------------------

/**
 * Converts a single sRGB channel byte (0–255) to linear light (0–1).
 * Applies the sRGB inverse companding curve (IEC 61966-2-1).
 *
 * @param {number} val - An sRGB channel value in the range 0–255.
 * @returns {number} The linearised value in the range 0–1.
 */
function srgbToLinear(val) {
  const v = val / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/**
 * Applies sRGB gamma encoding to a linear light value (0–1).
 * Converts linear light back to the sRGB (perceptual) scale.
 *
 * @param {number} val - Linear light value; may be outside [0, 1] for out-of-gamut colours.
 * @returns {number} The gamma-encoded value in the range [0, 1] (not clamped).
 */
function linearToSrgb(val) {
  return val <= 0.0031308 ? 12.92 * val : 1.055 * val ** (1 / 2.4) - 0.055;
}

/**
 * Applies the CIE Lab f() function used in the XYZ → Lab conversion.
 * Uses the standard epsilon (ε = (6/29)³) and kappa (κ = (29/6)²/3) constants.
 *
 * @param {number} t - Normalised XYZ channel value (e.g. X/Xn).
 * @returns {number} The transformed value.
 */
function labF(t) {
  const epsilon = (6 / 29) ** 3; // ≈ 0.008856
  const kappa = (1 / 3) * (29 / 6) ** 2; // ≈ 7.787
  return t > epsilon ? t ** (1 / 3) : kappa * t + 4 / 29;
}

/**
 * Clamps a value to the range [min, max].
 *
 * @param {number} val - The value to clamp.
 * @param {number} min - The lower bound.
 * @param {number} max - The upper bound.
 * @returns {number} The clamped value.
 */
function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

// ---------------------------------------------------------------------------
// Public conversion functions
// ---------------------------------------------------------------------------

/**
 * Converts an sRGB colour to CIELAB (D65 illuminant).
 *
 * Conversion chain: sRGB → linear sRGB → XYZ (D65) → CIELAB.
 * Uses the IEC 61966-2-1 sRGB standard and the CIE 1976 L*a*b* formula.
 *
 * @param {{ r: number, g: number, b: number }} rgb - sRGB colour with channels 0–255.
 * @returns {{ l: number, a: number, b: number }} CIELAB colour.
 *   `l` is in the range 0–100; `a` and `b` are typically in the range ±128.
 * @throws {RangeError} If any channel value is outside the range 0–255.
 *
 * @example
 * rgbToLab({ r: 255, g: 0, b: 0 });
 * // => { l: 53.23, a: 80.11, b: 67.22 }
 *
 * @example
 * rgbToLab({ r: 0, g: 0, b: 0 });
 * // => { l: 0, a: 0, b: 0 }
 */
export function rgbToLab({ r, g, b }) {
  for (const [channel, val] of [['r', r], ['g', g], ['b', b]]) {
    if (val < 0 || val > 255) {
      throw new RangeError(
        `RGB channel values must be in range 0–255. ` +
        `Got ${channel}=${val}. Received: rgb(${r}, ${g}, ${b})`
      );
    }
  }

  // Linearise sRGB
  const rLin = srgbToLinear(r);
  const gLin = srgbToLinear(g);
  const bLin = srgbToLinear(b);

  // RGB → XYZ (D65 matrix, IEC 61966-2-1)
  const X = 0.4124564 * rLin + 0.3575761 * gLin + 0.1804375 * bLin;
  const Y = 0.2126729 * rLin + 0.7151522 * gLin + 0.0721750 * bLin;
  const Z = 0.0193339 * rLin + 0.1191920 * gLin + 0.9503041 * bLin;

  // XYZ → Lab
  const fx = labF(X / D65.x);
  const fy = labF(Y / D65.y);
  const fz = labF(Z / D65.z);

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

/**
 * Converts an HSL colour to sRGB.
 *
 * Uses the standard HSL-to-RGB sector algorithm.
 *
 * @param {{ h: number, s: number, l: number }} hsl - HSL colour.
 *   `h` is hue in degrees [0, 360), `s` is saturation in [0, 100],
 *   `l` is lightness in [0, 100].
 * @returns {{ r: number, g: number, b: number }} sRGB colour with channels 0–255.
 *
 * @example
 * hslToRgb({ h: 0, s: 100, l: 50 });
 * // => { r: 255, g: 0, b: 0 }
 *
 * @example
 * hslToRgb({ h: 0, s: 0, l: 50 });
 * // => { r: 128, g: 128, b: 128 }
 */
export function hslToRgb({ h, s, l }) {
  const sn = s / 100;
  const ln = l / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;

  let r1, g1, b1;
  if (h < 60)      { r1 = c; g1 = x; b1 = 0; }
  else if (h < 120) { r1 = x; g1 = c; b1 = 0; }
  else if (h < 180) { r1 = 0; g1 = c; b1 = x; }
  else if (h < 240) { r1 = 0; g1 = x; b1 = c; }
  else if (h < 300) { r1 = x; g1 = 0; b1 = c; }
  else              { r1 = c; g1 = 0; b1 = x; }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

/**
 * Converts an HSV (also known as HSB) colour to sRGB.
 *
 * Uses the standard HSV-to-RGB sector algorithm.
 *
 * @param {{ h: number, s: number, v: number }} hsv - HSV colour.
 *   `h` is hue in degrees [0, 360), `s` is saturation in [0, 100],
 *   `v` is value (brightness) in [0, 100].
 * @returns {{ r: number, g: number, b: number }} sRGB colour with channels 0–255.
 *
 * @example
 * hsvToRgb({ h: 0, s: 100, v: 100 });
 * // => { r: 255, g: 0, b: 0 }
 *
 * @example
 * hsvToRgb({ h: 0, s: 0, v: 0 });
 * // => { r: 0, g: 0, b: 0 }
 */
export function hsvToRgb({ h, s, v }) {
  const sn = s / 100;
  const vn = v / 100;

  const i = Math.floor(h / 60) % 6;
  const f = h / 60 - Math.floor(h / 60);
  const p = vn * (1 - sn);
  const q = vn * (1 - f * sn);
  const t = vn * (1 - (1 - f) * sn);

  let r, g, b;
  switch (i) {
    case 0: r = vn; g = t;  b = p;  break;
    case 1: r = q;  g = vn; b = p;  break;
    case 2: r = p;  g = vn; b = t;  break;
    case 3: r = p;  g = q;  b = vn; break;
    case 4: r = t;  g = p;  b = vn; break;
    default: r = vn; g = p; b = q;  break; // case 5
  }

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

/**
 * Converts an OKLCH colour to sRGB.
 *
 * Conversion chain: OKLCH → OKLab → linear sRGB → sRGB.
 * The OKLab colour space was designed by Björn Ottosson (2020) for perceptual
 * uniformity. Colours outside the sRGB gamut are clamped to [0, 255].
 *
 * @param {{ l: number, c: number, h: number }} oklch - OKLCH colour.
 *   `l` is perceptual lightness in [0, 1], `c` is chroma (typically 0–0.4),
 *   `h` is hue angle in degrees [0, 360).
 * @returns {{ r: number, g: number, b: number }} sRGB colour with channels 0–255.
 *   Out-of-gamut values are clamped to 0–255.
 *
 * @example
 * // OKLCH for sRGB red (#FF0000) is approximately:
 * oklchToRgb({ l: 0.6279554, c: 0.2576880, h: 29.2338 });
 * // => { r: 255, g: 0, b: 0 }
 *
 * @example
 * // Black
 * oklchToRgb({ l: 0, c: 0, h: 0 });
 * // => { r: 0, g: 0, b: 0 }
 */
export function oklchToRgb({ l, c, h }) {
  // OKLCH → OKLab (polar to Cartesian)
  const hRad = h * (Math.PI / 180);
  const okL = l;
  const okA = c * Math.cos(hRad);
  const okB = c * Math.sin(hRad);

  // OKLab → linear sRGB (two-step matrix; Ottosson 2020)
  // Step 1: OKLab → LMS (intermediate)
  const l_ = okL + 0.3963377774 * okA + 0.2158037573 * okB;
  const m_ = okL - 0.1055613458 * okA - 0.0638541728 * okB;
  const s_ = okL - 0.0894841775 * okA - 1.2914855480 * okB;

  // Step 2: cube to get linear LMS
  const lm = l_ ** 3;
  const mm = m_ ** 3;
  const sm = s_ ** 3;

  // Step 3: LMS → linear sRGB
  const rLin = +4.0767416621 * lm - 3.3077115913 * mm + 0.2309699292 * sm;
  const gLin = -1.2684380046 * lm + 2.6097574011 * mm - 0.3413193965 * sm;
  const bLin = -0.0041960863 * lm - 0.7034186147 * mm + 1.7076147010 * sm;

  // Apply sRGB gamma and clamp out-of-gamut values
  return {
    r: clamp(Math.round(linearToSrgb(rLin) * 255), 0, 255),
    g: clamp(Math.round(linearToSrgb(gLin) * 255), 0, 255),
    b: clamp(Math.round(linearToSrgb(bLin) * 255), 0, 255),
  };
}
