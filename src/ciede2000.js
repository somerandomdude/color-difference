/**
 * CIEDE2000 color difference algorithm.
 * Implements the formula from Sharma, Wu & Dalal (2005):
 * "The CIEDE2000 Color-Difference Formula: Implementation Notes,
 * Supplementary Test Data, and Mathematical Observations"
 *
 * @module ciede2000
 */

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Converts degrees to radians.
 *
 * @param {number} deg - Angle in degrees.
 * @returns {number} Angle in radians.
 */
function toRad(deg) {
  return deg * DEG_TO_RAD;
}

/**
 * Computes atan2 in degrees, normalised to the range [0, 360).
 * Returns 0 when chroma is zero (achromatic colour) to avoid NaN.
 *
 * @param {number} b - The y component (Lab b*).
 * @param {number} a - The x component (adjusted Lab a').
 * @param {number} chroma - The chroma C' for the colour; if 0 the hue is undefined and 0 is returned.
 * @returns {number} Hue angle in degrees [0, 360).
 */
function atan2Deg(b, a, chroma) {
  if (chroma === 0) return 0;
  const angle = Math.atan2(b, a) * RAD_TO_DEG;
  return angle >= 0 ? angle : angle + 360;
}

/**
 * Computes the CIEDE2000 color difference (ΔE₀₀) between two CIELAB colours.
 *
 * Implements the full Sharma et al. 2005 formula with parametric weighting
 * factors kL = kC = kH = 1 (the standard perceptual defaults).
 *
 * CIEDE2000 values have the following perceptual interpretations:
 * - 0: identical colours
 * - ≤ 1: difference imperceptible to the human eye
 * - 1–2: perceptible on close inspection
 * - 2–10: clearly perceptible at a glance
 * - 100: maximum possible difference (black vs. white in some directions)
 *
 * @param {{ l: number, a: number, b: number }} lab1 - First CIELAB colour.
 *   `l` is CIE L* (0–100); `a` and `b` are chromatic coordinates (unbounded).
 * @param {{ l: number, a: number, b: number }} lab2 - Second CIELAB colour.
 *   Same conventions as `lab1`.
 * @returns {number} The CIEDE2000 ΔE value (≥ 0).
 * @throws {TypeError} If `lab1` or `lab2` are not plain objects with numeric `l`, `a`, `b` fields.
 *
 * @example
 * ciede2000({ l: 50, a: 2.6772, b: -79.7751 }, { l: 50, a: 0, b: -82.7485 });
 * // => 2.0425
 *
 * @example
 * // Identical colours return 0
 * ciede2000({ l: 50, a: 0, b: 0 }, { l: 50, a: 0, b: 0 });
 * // => 0
 */
export function ciede2000(lab1, lab2) {
  if (
    lab1 === null ||
    typeof lab1 !== 'object' ||
    typeof lab1.l !== 'number' ||
    typeof lab1.a !== 'number' ||
    typeof lab1.b !== 'number'
  ) {
    throw new TypeError(
      'lab1 must be an object with numeric l, a, b fields. ' +
      `Received: ${JSON.stringify(lab1)}`
    );
  }
  if (
    lab2 === null ||
    typeof lab2 !== 'object' ||
    typeof lab2.l !== 'number' ||
    typeof lab2.a !== 'number' ||
    typeof lab2.b !== 'number'
  ) {
    throw new TypeError(
      'lab2 must be an object with numeric l, a, b fields. ' +
      `Received: ${JSON.stringify(lab2)}`
    );
  }

  const { l: L1, a: a1, b: b1 } = lab1;
  const { l: L2, a: a2, b: b2 } = lab2;

  // Step 1: Compute C*ab (chroma in a*b* space)
  const C1ab = Math.sqrt(a1 * a1 + b1 * b1);
  const C2ab = Math.sqrt(a2 * a2 + b2 * b2);

  // Step 2: Compute G factor (a* axis adjustment for improved hue uniformity)
  const C_bar_ab = (C1ab + C2ab) / 2;
  const C_bar_ab7 = C_bar_ab ** 7;
  const G = 0.5 * (1 - Math.sqrt(C_bar_ab7 / (C_bar_ab7 + 25 ** 7)));

  // Step 3: Compute adjusted a' values
  const a1p = a1 * (1 + G);
  const a2p = a2 * (1 + G);

  // Step 4: Compute C' (chroma in adjusted space)
  const C1p = Math.sqrt(a1p * a1p + b1 * b1);
  const C2p = Math.sqrt(a2p * a2p + b2 * b2);

  // Step 5: Compute h' (hue angle, 0–360°; 0 when achromatic)
  const h1p = atan2Deg(b1, a1p, C1p);
  const h2p = atan2Deg(b2, a2p, C2p);

  // Step 6: Compute ΔL', ΔC', Δh'
  const dLp = L2 - L1;
  const dCp = C2p - C1p;

  let dhp;
  if (C1p === 0 || C2p === 0) {
    dhp = 0;
  } else {
    const diff = h2p - h1p;
    if (Math.abs(diff) <= 180) {
      dhp = diff;
    } else if (diff > 180) {
      dhp = diff - 360;
    } else {
      // diff < -180
      dhp = diff + 360;
    }
  }

  // Step 7: Compute ΔH'
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(toRad(dhp / 2));

  // Step 8: Compute mean L̄', C̄', H̄'
  const Lp_bar = (L1 + L2) / 2;
  const Cp_bar = (C1p + C2p) / 2;

  let hp_bar;
  if (C1p === 0 || C2p === 0) {
    hp_bar = h1p + h2p;
  } else if (Math.abs(h1p - h2p) <= 180) {
    hp_bar = (h1p + h2p) / 2;
  } else if (h1p + h2p < 360) {
    hp_bar = (h1p + h2p + 360) / 2;
  } else {
    hp_bar = (h1p + h2p - 360) / 2;
  }

  // Step 9: Compute T (hue rotation correction term)
  const T =
    1 -
    0.17 * Math.cos(toRad(hp_bar - 30)) +
    0.24 * Math.cos(toRad(2 * hp_bar)) +
    0.32 * Math.cos(toRad(3 * hp_bar + 6)) -
    0.20 * Math.cos(toRad(4 * hp_bar - 63));

  // Step 10: Compute weighting functions SL, SC, SH
  const Lp50sq = (Lp_bar - 50) ** 2;
  const SL = 1 + (0.015 * Lp50sq) / Math.sqrt(20 + Lp50sq);
  const SC = 1 + 0.045 * Cp_bar;
  const SH = 1 + 0.015 * Cp_bar * T;

  // Step 11: Compute rotation term RT
  const Cp_bar7 = Cp_bar ** 7;
  const RC = 2 * Math.sqrt(Cp_bar7 / (Cp_bar7 + 25 ** 7));
  const delta_theta = 30 * Math.exp(-(((hp_bar - 275) / 25) ** 2));
  const RT = -Math.sin(toRad(2 * delta_theta)) * RC;

  // Step 12: Assemble final ΔE₀₀
  // kL = kC = kH = 1 (standard parametric factors)
  const term_L = dLp / SL;
  const term_C = dCp / SC;
  const term_H = dHp / SH;

  return Math.sqrt(
    term_L ** 2 +
    term_C ** 2 +
    term_H ** 2 +
    RT * term_C * term_H
  );
}
