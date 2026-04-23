# color-diff

Compute the perceptual color difference between two colors using the **CIEDE2000** algorithm. Works as a CLI tool and as a Node.js module.

## Installation

```bash
npm install color-diff
```

To use as a global CLI tool:

```bash
npm install -g color-diff
```

## CLI Usage

```
color-diff <color1> <color2> [options]
```

### Options

| Option | Short | Description |
|---|---|---|
| `--format <fmt>` | `-f` | Color format for both colors (default: `auto`) |
| `--format1 <fmt>` | | Color format for `color1` only |
| `--format2 <fmt>` | | Color format for `color2` only |
| `--json` | `-j` | Output result as JSON |
| `--help` | `-h` | Show help |
| `--version` | `-v` | Show version number |

### Supported Formats

| Format | Examples |
|---|---|
| `auto` | Detect automatically (default) |
| `hex` | `#FF0000`, `#F00`, `FF0000` |
| `rgb` | `rgb(255, 0, 0)`, `255,0,0` |
| `hsl` | `hsl(0, 100%, 50%)`, `0,100%,50%` |
| `hsv` | `hsv(0, 100%, 100%)`, `0,100%,100%` |
| `oklch` | `oklch(0.628, 0.258, 29.2)`, `0.628,0.258,29.2` |
| `name` | `red`, `coral`, `rebeccapurple` |

### Examples

```bash
# Compare two hex colors
color-diff "#FF0000" "#0000FF"
# Color 1: rgb(255, 0, 0) → Lab(53.24, 80.09, 67.20)
# Color 2: rgb(0, 0, 255) → Lab(32.30, 79.19, -107.86)
# Delta-E (CIEDE2000): 52.8814

# Compare color names
color-diff red blue

# Compare different formats
color-diff "rgb(255,0,0)" "hsl(240,100%,50%)"

# Compare HSL colors explicitly
color-diff "hsl(0,100%,50%)" "hsl(240,100%,50%)" --format hsl

# Use OKLCH format
color-diff "oklch(0.628,0.258,29.2)" "oklch(0.452,0.313,264.1)"

# Mix formats with --format1 / --format2
color-diff "FF0000" "blue" --format1 hex --format2 name

# Output as JSON for scripting
color-diff "#FF0000" "#0000FF" --json
```

**JSON output:**

```json
{
  "color1": {
    "input": "#FF0000",
    "rgb": { "r": 255, "g": 0, "b": 0 },
    "lab": { "l": 53.24, "a": 80.09, "b": 67.2 }
  },
  "color2": {
    "input": "#0000FF",
    "rgb": { "r": 0, "g": 0, "b": 255 },
    "lab": { "l": 32.3, "a": 79.19, "b": -107.86 }
  },
  "deltaE": 52.8814
}
```

## Module Usage

```js
import { colorDifference, parseColor, toLab } from 'color-diff';
```

### `colorDifference(color1, color2, options?)`

Computes the CIEDE2000 delta-E between two colors. Returns a number ≥ 0.

```js
// Auto-detect format (both hex)
colorDifference('#FF0000', '#0000FF');
// => 52.88

// Color names
colorDifference('red', 'cornflowerblue');

// Mixed formats
colorDifference('rgb(255, 0, 0)', 'hsl(240, 100%, 50%)');

// HSL objects
colorDifference({ h: 0, s: 100, l: 50 }, { h: 240, s: 100, l: 50 });

// Explicit format for both
colorDifference('FF0000', '0000FF', { format: 'hex' });

// Different formats per color
colorDifference('red', '#0000FF', {
  format1: 'name',
  format2: 'hex',
});

// OKLCH
colorDifference(
  { l: 0.6279554, c: 0.2576880, h: 29.2338 },
  { l: 0.4520, c: 0.3132, h: 264.052 },
  { format: 'oklch' }
);
```

**Options:**

| Option | Type | Description |
|---|---|---|
| `format` | `string` | Format for both colors (`'hex'`, `'rgb'`, `'hsl'`, `'hsv'`, `'oklch'`, `'name'`, `'auto'`) |
| `format1` | `string` | Format for `color1` only (overrides `format`) |
| `format2` | `string` | Format for `color2` only (overrides `format`) |

### `parseColor(input, format?)`

Parses a color in any supported format and returns `{ r, g, b }` with integer channel values 0–255.

```js
parseColor('#FF0000');                        // => { r: 255, g: 0, b: 0 }
parseColor('red');                            // => { r: 255, g: 0, b: 0 }
parseColor('rgb(255, 0, 0)');                 // => { r: 255, g: 0, b: 0 }
parseColor('hsl(0, 100%, 50%)');              // => { r: 255, g: 0, b: 0 }
parseColor({ h: 0, s: 100, l: 50 }, 'hsl');  // => { r: 255, g: 0, b: 0 }
parseColor({ l: 0.628, c: 0.258, h: 29.2 }, 'oklch'); // => { r: 255, g: ~0, b: ~0 }
```

### `toLab(rgb)`

Converts an sRGB color `{ r, g, b }` (channels 0–255) to CIELAB `{ l, a, b }`.

```js
toLab({ r: 255, g: 0, b: 0 });
// => { l: 53.24, a: 80.09, b: 67.20 }

toLab({ r: 0, g: 0, b: 0 });
// => { l: 0, a: 0, b: 0 }
```

## Input Formats Reference

All of the following are equivalent ways to specify pure red (`#FF0000`):

| Format | String form | Object form |
|---|---|---|
| `hex` | `#FF0000`, `#F00`, `FF0000` | — |
| `rgb` | `rgb(255, 0, 0)`, `255,0,0` | `{ r: 255, g: 0, b: 0 }` |
| `hsl` | `hsl(0, 100%, 50%)`, `0,100%,50%` | `{ h: 0, s: 100, l: 50 }` |
| `hsv` | `hsv(0, 100%, 100%)`, `0,100%,100%` | `{ h: 0, s: 100, v: 100 }` |
| `oklch` | `oklch(0.628, 0.258, 29.2)` | `{ l: 0.628, c: 0.258, h: 29.2 }` |
| `name` | `red` | — |

**Value ranges:**

| Format | Field | Range |
|---|---|---|
| RGB | `r`, `g`, `b` | 0–255 (integer) |
| HSL | `h` | 0–360 |
| HSL | `s`, `l` | 0–100 (percent) |
| HSV | `h` | 0–360 |
| HSV | `s`, `v` | 0–100 (percent) |
| OKLCH | `l` | 0–1 |
| OKLCH | `c` | 0–0.4+ (chroma; no hard upper bound) |
| OKLCH | `h` | 0–360 |

## Delta-E Interpretation

| Delta-E | Perception |
|---|---|
| 0 | Identical colors |
| ≤ 1 | Imperceptible to the human eye |
| 1–2 | Perceptible on close inspection |
| 2–10 | Clearly perceptible at a glance |
| 11–49 | Colors are more similar than opposite |
| ~100 | Maximum difference (e.g. black vs. white) |

## About CIEDE2000

CIEDE2000 (ΔE₀₀) is the most accurate standard for measuring perceptual color difference, developed by Sharma, Wu & Dalal (2005). It improves on CIE94 and CIE76 by better matching human color perception across:

- Lightness (with emphasis on near-50 midtones)
- Chroma (saturation-based weighting)
- Hue (including a rotation term for the blue region where CIE94 was inaccurate)

All conversions use the **sRGB** color space with the **D65 illuminant** (the standard for web and screen colors).

## Error Messages

The library provides descriptive, actionable error messages:

```
Unknown color name 'fuschia'. Did you mean 'fuchsia'?
See https://www.w3.org/TR/css-color-3/#svg-color for valid names.

Invalid hex color '#ZZZZZZ'.
Expected '#RGB', '#RRGGBB', or 'RRGGBB' with hexadecimal digits (0-9, a-f).

RGB values must be in range 0–255. Got r=300. Received: "rgb(300, 0, 0)"

OKLCH lightness must be in range 0–1. Got: 1.5
```

## Development

```bash
# Install dependencies
npm install

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## License

MIT
