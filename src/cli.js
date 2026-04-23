#!/usr/bin/env node
/**
 * color-diff CLI
 *
 * Computes the CIEDE2000 perceptual color difference between two colors.
 * Accepts colors in any supported format: hex, RGB, HSL, HSV, OKLCH, or CSS name.
 *
 * Usage: color-diff <color1> <color2> [options]
 *
 * @module cli
 */

import { parseArgs } from 'node:util';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { colorDifference, parseColor, toLab } from './index.js';

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

const pkg = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8')
);

// ---------------------------------------------------------------------------
// Help text
// ---------------------------------------------------------------------------

const HELP = `
Usage: color-diff <color1> <color2> [options]

Compute the CIEDE2000 perceptual color difference between two colors.

Arguments:
  <color1>              First color (any supported format)
  <color2>              Second color (any supported format)

Options:
  -f, --format <fmt>    Format for both colors (default: auto)
      --format1 <fmt>   Format for color1 only (overrides --format)
      --format2 <fmt>   Format for color2 only (overrides --format)
  -j, --json            Output result as JSON
  -h, --help            Show this help message
  -v, --version         Show version number

Supported formats:
  auto    Detect format automatically (default)
  hex     #FF0000, #F00, FF0000
  rgb     rgb(255, 0, 0), 255,0,0
  hsl     hsl(0, 100%, 50%), 0,100%,50%
  hsv     hsv(0, 100%, 100%), 0,100%,100%
  oklch   oklch(0.628, 0.258, 29.2), 0.628,0.258,29.2
  name    red, coral, rebeccapurple

CIEDE2000 interpretation:
  0       Identical colors
  ≤ 1     Imperceptible to the human eye
  1–2     Perceptible on close inspection
  2–10    Clearly perceptible at a glance
  ~100    Maximum difference (e.g. black vs white)

Examples:
  color-diff "#FF0000" "#0000FF"
  color-diff red blue
  color-diff "rgb(255,0,0)" "hsl(240,100%,50%)"
  color-diff "hsl(0,100%,50%)" "hsl(240,100%,50%)" --format hsl
  color-diff "0.628,0.258,29.2" "0,0,0" --format oklch --json
  color-diff FF0000 0000FF --format hex
`.trim();

// ---------------------------------------------------------------------------
// Argument parsing
// ---------------------------------------------------------------------------

let values, positionals;
try {
  ({ values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
      format:  { type: 'string',  short: 'f' },
      format1: { type: 'string' },
      format2: { type: 'string' },
      json:    { type: 'boolean', short: 'j', default: false },
      help:    { type: 'boolean', short: 'h', default: false },
      version: { type: 'boolean', short: 'v', default: false },
    },
    allowPositionals: true,
  }));
} catch (err) {
  process.stderr.write(`Error: ${err.message}\nRun 'color-diff --help' for usage.\n`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Flag handling
// ---------------------------------------------------------------------------

if (values.help) {
  process.stdout.write(HELP + '\n');
  process.exit(0);
}

if (values.version) {
  process.stdout.write(`${pkg.version}\n`);
  process.exit(0);
}

if (positionals.length < 2) {
  process.stderr.write(
    `Error: Two color arguments are required.\n` +
    `Usage: color-diff <color1> <color2> [options]\n` +
    `Run 'color-diff --help' for usage.\n`
  );
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Color computation
// ---------------------------------------------------------------------------

const [rawColor1, rawColor2] = positionals;
const fmt1 = values.format1 ?? values.format ?? 'auto';
const fmt2 = values.format2 ?? values.format ?? 'auto';

try {
  const rgb1 = parseColor(rawColor1, fmt1);
  const rgb2 = parseColor(rawColor2, fmt2);
  const lab1 = toLab(rgb1);
  const lab2 = toLab(rgb2);
  const deltaE = colorDifference(rawColor1, rawColor2, {
    format1: fmt1,
    format2: fmt2,
  });

  if (values.json) {
    const result = {
      color1: {
        input: rawColor1,
        rgb: rgb1,
        lab: {
          l: Math.round(lab1.l * 100) / 100,
          a: Math.round(lab1.a * 100) / 100,
          b: Math.round(lab1.b * 100) / 100,
        },
      },
      color2: {
        input: rawColor2,
        rgb: rgb2,
        lab: {
          l: Math.round(lab2.l * 100) / 100,
          a: Math.round(lab2.a * 100) / 100,
          b: Math.round(lab2.b * 100) / 100,
        },
      },
      deltaE: Math.round(deltaE * 10000) / 10000,
    };
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } else {
    const fmtLab = ({ l, a, b }) =>
      `Lab(${l.toFixed(2)}, ${a.toFixed(2)}, ${b.toFixed(2)})`;
    const fmtRgb = ({ r, g, b }) => `rgb(${r}, ${g}, ${b})`;

    process.stdout.write(
      `Color 1: ${fmtRgb(rgb1)} → ${fmtLab(lab1)}\n` +
      `Color 2: ${fmtRgb(rgb2)} → ${fmtLab(lab2)}\n` +
      `Delta-E (CIEDE2000): ${deltaE.toFixed(4)}\n`
    );
  }
} catch (err) {
  process.stderr.write(`Error: ${err.message}\n`);
  process.exit(1);
}
