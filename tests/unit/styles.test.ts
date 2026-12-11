import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const layoutsCss = readFileSync('src/styles/layouts.css', 'utf8');

const astroFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return astroFiles(path);
    return entry.name.endsWith('.astro') ? [path] : [];
  });

describe('layouts.css', () => {
  it('repeats the same mobile breakpoint in every variant block (ADR-0012)', () => {
    const breakpoints = [...layoutsCss.matchAll(/@media \(([^)]+)\)/g)].map((m) => m[1]);
    expect(breakpoints.length).toBeGreaterThanOrEqual(3);
    expect(new Set(breakpoints).size).toBe(1);
  });

  it('lets [data-hold] rules set only paint tokens (ADR-0010)', () => {
    const holdRules = [...layoutsCss.matchAll(/\[data-hold='[a-z-]+'\] \{([^}]*)\}/g)].map((m) => m[1] as string);
    expect(holdRules.length).toBeGreaterThan(0);
    for (const body of holdRules) {
      for (const [, name] of body.matchAll(/(--[a-z0-9-]+)\s*:/g)) {
        expect(name, `${name} in a [data-hold] rule`).toMatch(/^--(color|shadow|radius|cursor)-/);
      }
    }
  });
});

describe('component styles', () => {
  const files = [...astroFiles('src/components'), ...astroFiles('src/pages'), ...astroFiles('src/layouts')];
  // Raw values a component may not hold (ADR-0012): colours, lengths, angles, durations.
  const UNITS = 'px|rem|em|ex|ch|lh|vw|vh|vmin|vmax|dvh|svh|lvh|dvw|svw|lvw|cqw|cqh|cqi|cqb|pt|pc|cm|mm|in|fr|deg|rad|turn|ms|s';
  const forbidden = [
    { name: 'hex colour', pattern: /#[0-9a-fA-F]{3,8}\b/ },
    { name: 'colour function', pattern: /\b(rgb|rgba|hsl|hsla|hwb|oklch|oklab|lab|lch|color|color-mix|light-dark)\(/ },
    { name: 'named colour', pattern: /(?<![\w-])(white|black|red|green|blue|gray|grey|silver|navy|orange|yellow|purple)(?![\w-])/i },
    { name: 'length, angle or duration', pattern: new RegExp(`(?<![\\w])-?\\d*\\.?\\d+(${UNITS})\\b`) },
    { name: 'percentage other than 100%', pattern: /(?<![\w-])-?(?!100%)\d*\.?\d+%/ },
  ];
  // Only declaration values are checked, so selectors such as #add cannot trip the hex rule.
  const declarationValues = (css: string) => [...css.matchAll(/:\s*([^;{}]+);/g)].map((m) => m[1] as string).join('\n');

  it.each(files)('%s uses only tokens in its <style> and style attributes', (file) => {
    const source = readFileSync(file, 'utf8');
    const styles = [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1] as string).join('\n');
    const values = declarationValues(styles);
    for (const rule of forbidden) expect(values.match(rule.pattern)?.[0], `${rule.name} in ${file}`).toBeUndefined();
    // A style attribute may only set custom properties (ADR-0012).
    for (const [, attr] of source.matchAll(/\sstyle=\{?[`"']([^`"']*)[`"']\}?/g)) {
      for (const declaration of (attr as string).split(';').filter((d) => d.trim())) {
        expect(declaration.trim(), `style attribute in ${file}`).toMatch(/^--[a-z0-9-]+\s*:/);
      }
    }
  });
});
