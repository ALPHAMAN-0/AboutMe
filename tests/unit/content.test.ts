import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  HEADLINE_MAX,
  ROLES,
  cursorSchema,
  experienceSchema,
  layoutSchema,
  profileSchema,
} from '../../src/content/schemas';

const json = (path: string): Array<Record<string, unknown>> => JSON.parse(readFileSync(path, 'utf8'));
const css = (path: string) => readFileSync(path, 'utf8');
const tokenNames = new Set(
  [...css('src/styles/tokens.css').matchAll(/--([a-z0-9-]+)\s*:/g)].map((m) => m[1] as string),
);
const without = (record: Record<string, unknown>, key: string) => {
  const copy = { ...record };
  delete copy[key];
  return copy;
};

describe('profile', () => {
  const records = json('src/content/profile.json');
  it('holds exactly one record, id "siam"', () => {
    expect(records).toHaveLength(1);
    expect(records[0]?.id).toBe('siam');
  });
  it('matches the schema', () => {
    expect(profileSchema.safeParse(without(records[0] ?? {}, 'id')).error).toBeUndefined();
  });
  it('rejects a missing field and a wrong type', () => {
    const good = without(records[0] ?? {}, 'id');
    expect(profileSchema.safeParse(without(good, 'email')).success).toBe(false);
    expect(profileSchema.safeParse({ ...good, proof: 'four facts' }).success).toBe(false);
  });
});

describe('experience', () => {
  const records = json('src/content/experience.json');
  it('has unique ids and matches the schema', () => {
    expect(new Set(records.map((r) => r.id)).size).toBe(records.length);
    for (const record of records) expect(experienceSchema.safeParse(without(record, 'id')).error).toBeUndefined();
  });
});

describe('cursors', () => {
  const records = json('src/content/cursors.json');
  it('has 4 to 6 cast members with unique ids and roles', () => {
    expect(records.length).toBeGreaterThanOrEqual(4);
    expect(records.length).toBeLessThanOrEqual(6);
    expect(new Set(records.map((r) => r.id)).size).toBe(records.length);
    expect(new Set(records.map((r) => r.role)).size).toBe(records.length);
  });
  it('matches the schema, and each colour names a token in tokens.css', () => {
    for (const record of records) {
      const parsed = cursorSchema.parse(without(record, 'id'));
      expect(ROLES).toContain(parsed.role);
      expect(tokenNames.has(parsed.color), `--${parsed.color} in tokens.css`).toBe(true);
    }
  });
  it('rejects a raw colour value', () => {
    expect(cursorSchema.safeParse({ name: 'X', role: 'planner', color: '#ff0000', speed: 1 }).success).toBe(false);
  });
});

describe('layouts', () => {
  const records = json('src/content/layouts.json');
  const layoutsCss = css('src/styles/layouts.css');
  it('has three variants with unique ids and orders', () => {
    expect(records).toHaveLength(3);
    expect(new Set(records.map((r) => r.id)).size).toBe(3);
    expect(new Set(records.map((r) => r.order)).size).toBe(3);
  });
  it('matches the schema, with headlines inside the typing budget', () => {
    for (const record of records) {
      const parsed = layoutSchema.parse(without(record, 'id'));
      expect(parsed.copy?.headline.length ?? 0).toBeLessThanOrEqual(HEADLINE_MAX);
    }
    expect(layoutSchema.safeParse({ label: 'X', order: 9, tokens: ['color-paper'], copy: { headline: 'x'.repeat(HEADLINE_MAX + 1) } }).success).toBe(false);
  });
  it('lists only tokens that exist', () => {
    const declared = new Set([...tokenNames, ...[...layoutsCss.matchAll(/--([a-z0-9-]+)\s*:/g)].map((m) => m[1] as string)]);
    for (const record of records) for (const token of record.tokens as string[]) expect(declared.has(token), `--${token}`).toBe(true);
  });
  it('has exactly one size block, one paint block and one copy rule per variant in layouts.css, in order', () => {
    const ids = [...records].sort((a, b) => (a.order as number) - (b.order as number)).map((r) => r.id as string);
    const sizeBlocks = [...layoutsCss.matchAll(/^:root\[data-variant='([a-z-]+)'\] \{/gm)].map((m) => m[1]);
    expect(sizeBlocks).toEqual(ids);
    for (const id of ids) {
      expect(layoutsCss.match(new RegExp(`\\[data-hold='${id}'\\]`, 'g'))).toHaveLength(1);
      expect(layoutsCss.match(new RegExp(`\\[data-copy='${id}'\\]`, 'g'))).toHaveLength(1);
    }
  });
});
