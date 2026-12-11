// Zod schemas for the data collections. Kept apart from src/content.config.ts so unit tests can
// validate the JSON files without running Astro.
import { z } from 'astro/zod';

export const ROLES = ['planner', 'architect', 'designer', 'writer', 'reviewer'] as const;
export type Role = (typeof ROLES)[number];

/** Longest headline the Writer types inside the rebuild budget (DESIGN.md §1.2). */
export const HEADLINE_MAX = 40;

/** Home-page blocks that show case studies (DESIGN.md §1.1). */
export const CASE_BLOCKS = ['case-pos', 'case-bots', 'case-harness', 'case-products', 'case-tools'] as const;

const text = z.string().trim().min(1);
/** A link target: https, mailto, or a path on this site. */
export const href = z.string().regex(/^(https:\/\/|mailto:|\/(?!\/))/, 'links must start with https://, mailto: or a single /');
const link = z.object({ label: text, href });
const fact = z.object({
  value: text,
  label: text,
  detail: text,
  /** Where the fact comes from: the CV, a repository, or a page on `main`. */
  source: text,
  /** When a changing figure was captured, as YYYY-MM-DD or a [[placeholder]]. */
  asOf: text.optional(),
});

export const profileSchema = z.object({
  name: text,
  role: text,
  location: text,
  headline: text.max(HEADLINE_MAX),
  eyebrow: text,
  lede: text,
  email: z.email(),
  cv: z.object({ href: z.string().regex(/^\/(?!\/)/, 'the CV must be a path on this site'), label: text }),
  links: z.array(link).min(1),
  proof: z.array(fact).length(4),
  stack: z.array(z.object({ title: text, body: text, tags: z.array(text).min(1) })).length(3),
  repos: z.array(z.object({ name: text, summary: text, href: z.url() })).min(1).max(6),
  about: text,
  site: z.object({ title: text, description: text.max(160) }),
});

export const experienceSchema = z.object({
  kind: z.enum(['work', 'education']),
  title: text,
  org: text,
  start: text,
  end: text,
  summary: text,
  order: z.number().int().nonnegative(),
});

export const cursorSchema = z.object({
  name: text,
  role: z.enum(ROLES),
  /** A token name from tokens.css without the leading dashes, e.g. `cursor-planner` (ADR-0012). */
  color: z.string().regex(/^cursor-[a-z]+$/, 'color must name a --cursor-<role> token, e.g. "cursor-planner"'),
  speed: z.number().min(0.5).max(2),
});

export const layoutSchema = z.object({
  label: text,
  order: z.number().int().nonnegative(),
  /** Paint tokens the Designer's swatch shows, by name without dashes (ADR-0012). */
  tokens: z
    .array(z.string().regex(/^(color|shadow|radius)-[a-z0-9-]+$/, 'tokens must name paint tokens, e.g. "color-accent"'))
    .min(1),
  copy: z.object({ headline: text.max(HEADLINE_MAX) }).optional(),
});

export type Profile = z.infer<typeof profileSchema>;
export type Experience = z.infer<typeof experienceSchema>;
export type Cursor = z.infer<typeof cursorSchema>;
export type Layout = z.infer<typeof layoutSchema>;
