import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = resolve(fileURLToPath(import.meta.url), '../../src/cli.js');

/**
 * Runs the CLI with the given arguments and returns the result.
 *
 * @param {...string} args - Command-line arguments to pass.
 * @returns {{ stdout: string, stderr: string, status: number }} The process result.
 */
function runCli(...args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
}

// ---------------------------------------------------------------------------
// Human-readable output
// ---------------------------------------------------------------------------

describe('CLI human-readable output', () => {
  it('outputs delta-E for two hex colors', () => {
    const result = runCli('#FF0000', '#0000FF');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/Delta-E \(CIEDE2000\)/);
    expect(result.stdout).toMatch(/52\.88/);
  });

  it('outputs color info for both colors', () => {
    const result = runCli('#FF0000', '#0000FF');
    expect(result.stdout).toMatch(/Color 1:/);
    expect(result.stdout).toMatch(/Color 2:/);
  });

  it('shows Lab values in output', () => {
    const result = runCli('red', 'blue');
    expect(result.stdout).toMatch(/Lab\(/);
  });

  it('shows rgb values in output', () => {
    const result = runCli('red', 'blue');
    expect(result.stdout).toMatch(/rgb\(255, 0, 0\)/);
    expect(result.stdout).toMatch(/rgb\(0, 0, 255\)/);
  });

  it('outputs 0.0000 for identical colors', () => {
    const result = runCli('#FF0000', '#FF0000');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/0\.0000/);
  });

  it('works with color names', () => {
    const result = runCli('red', 'blue');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/52\.88/);
  });

  it('works with rgb() strings', () => {
    const result = runCli('rgb(255,0,0)', 'rgb(0,0,255)');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/52\.88/);
  });

  it('works with hsl() strings', () => {
    const result = runCli('hsl(0,100%,50%)', 'hsl(240,100%,50%)');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/Delta-E/);
  });

  it('works with hsv() strings', () => {
    const result = runCli('hsv(0,100%,100%)', 'hsv(240,100%,100%)');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/Delta-E/);
  });

  it('works with oklch() strings', () => {
    const result = runCli('oklch(0.628,0.258,29.2)', 'oklch(0.452,0.313,264.1)');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/Delta-E/);
  });
});

// ---------------------------------------------------------------------------
// JSON output
// ---------------------------------------------------------------------------

describe('CLI --json output', () => {
  it('outputs valid JSON with --json', () => {
    const result = runCli('#FF0000', '#0000FF', '--json');
    expect(result.status).toBe(0);
    const data = JSON.parse(result.stdout);
    expect(data).toBeDefined();
  });

  it('JSON has deltaE field', () => {
    const result = runCli('#FF0000', '#0000FF', '--json');
    const data = JSON.parse(result.stdout);
    expect(data).toHaveProperty('deltaE');
    expect(typeof data.deltaE).toBe('number');
    expect(data.deltaE).toBeCloseTo(52.88, 0);
  });

  it('JSON has color1 and color2 fields', () => {
    const result = runCli('#FF0000', '#0000FF', '--json');
    const data = JSON.parse(result.stdout);
    expect(data).toHaveProperty('color1');
    expect(data).toHaveProperty('color2');
  });

  it('JSON color1 has rgb and lab sub-fields', () => {
    const result = runCli('#FF0000', '#0000FF', '--json');
    const data = JSON.parse(result.stdout);
    expect(data.color1).toHaveProperty('rgb');
    expect(data.color1).toHaveProperty('lab');
    expect(data.color1.rgb).toMatchObject({ r: 255, g: 0, b: 0 });
  });

  it('JSON color2 has correct Lab values', () => {
    const result = runCli('#FF0000', '#0000FF', '--json');
    const data = JSON.parse(result.stdout);
    expect(data.color2.lab.l).toBeCloseTo(32.30, 1);
  });

  it('JSON includes the original input strings', () => {
    const result = runCli('#FF0000', '#0000FF', '--json');
    const data = JSON.parse(result.stdout);
    expect(data.color1.input).toBe('#FF0000');
    expect(data.color2.input).toBe('#0000FF');
  });

  it('-j is the short form of --json', () => {
    const result = runCli('#FF0000', '#0000FF', '-j');
    expect(result.status).toBe(0);
    const data = JSON.parse(result.stdout);
    expect(data).toHaveProperty('deltaE');
  });
});

// ---------------------------------------------------------------------------
// Format options
// ---------------------------------------------------------------------------

describe('CLI format options', () => {
  it('--format applies to both colors', () => {
    const result = runCli('FF0000', '0000FF', '--format', 'hex');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/52\.88/);
  });

  it('-f is the short form of --format', () => {
    const result = runCli('FF0000', '0000FF', '-f', 'hex');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/52\.88/);
  });

  it('--format1 applies only to the first color', () => {
    const result = runCli('FF0000', '#0000FF', '--format1', 'hex');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/52\.88/);
  });

  it('--format2 applies only to the second color', () => {
    const result = runCli('#FF0000', '0000FF', '--format2', 'hex');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/52\.88/);
  });

  it('--format1 and --format2 can have different values', () => {
    const result = runCli('red', '0000FF', '--format1', 'name', '--format2', 'hex');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/52\.88/);
  });
});

// ---------------------------------------------------------------------------
// --help
// ---------------------------------------------------------------------------

describe('CLI --help', () => {
  it('prints usage with --help', () => {
    const result = runCli('--help');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/Usage: color-diff/);
  });

  it('-h is the short form of --help', () => {
    const result = runCli('-h');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/Usage:/);
  });

  it('help text lists supported formats', () => {
    const result = runCli('--help');
    expect(result.stdout).toMatch(/hex/);
    expect(result.stdout).toMatch(/rgb/);
    expect(result.stdout).toMatch(/hsl/);
    expect(result.stdout).toMatch(/hsv/);
    expect(result.stdout).toMatch(/oklch/);
    expect(result.stdout).toMatch(/name/);
  });

  it('help text includes --json option', () => {
    const result = runCli('--help');
    expect(result.stdout).toMatch(/--json/);
  });

  it('help text includes examples', () => {
    const result = runCli('--help');
    expect(result.stdout).toMatch(/Examples:/);
  });
});

// ---------------------------------------------------------------------------
// --version
// ---------------------------------------------------------------------------

describe('CLI --version', () => {
  it('prints the version number with --version', () => {
    const result = runCli('--version');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/\d+\.\d+\.\d+/);
  });

  it('-v is the short form of --version', () => {
    const result = runCli('-v');
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/\d+\.\d+/);
  });
});

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------

describe('CLI error handling', () => {
  it('exits with code 1 when color1 is invalid', () => {
    const result = runCli('notacolor', 'red');
    expect(result.status).toBe(1);
  });

  it('prints error to stderr when color1 is invalid', () => {
    const result = runCli('notacolor', 'red');
    expect(result.stderr).toMatch(/Error:/);
  });

  it('exits with code 1 when color2 is invalid', () => {
    const result = runCli('red', 'notacolor');
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/Error:/);
  });

  it('exits with code 1 when only one argument is provided', () => {
    const result = runCli('#FF0000');
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/Two color arguments are required/);
  });

  it('exits with code 1 when no arguments are provided', () => {
    const result = runCli();
    expect(result.status).toBe(1);
  });

  it('prints error to stderr for out-of-range RGB', () => {
    const result = runCli('rgb(300,0,0)', 'red');
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/Error:/);
  });

  it('prints helpful message about --help on argument errors', () => {
    const result = runCli('#FF0000');
    expect(result.stderr).toMatch(/--help/);
  });

  it('exits with code 1 for invalid --format value and wrong color', () => {
    const result = runCli('red', 'blue', '--format', 'cmyk');
    expect(result.status).toBe(1);
  });
});
