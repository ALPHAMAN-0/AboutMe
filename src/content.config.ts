import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CASE_BLOCKS, cursorSchema, experienceSchema, href, layoutSchema, profileSchema } from './content/schemas';

const profile = defineCollection({ loader: file('src/content/profile.json'), schema: profileSchema });
const experience = defineCollection({ loader: file('src/content/experience.json'), schema: experienceSchema });
const cursors = defineCollection({ loader: file('src/content/cursors.json'), schema: cursorSchema });
const layouts = defineCollection({ loader: file('src/content/layouts.json'), schema: layoutSchema });

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '*.mdx' }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().trim().min(1),
        /** Position on the home page and in lists, 1 first. */
        order: z.number().int().min(1).max(6),
        /** The home-page block this project appears in (DESIGN.md §1.1). */
        block: z.enum(CASE_BLOCKS),
        summary: z.string().trim().min(1).max(140),
        description: z.string().trim().min(1).max(160),
        kind: z.enum(['client', 'product', 'automation', 'harness']),
        year: z.string().trim().min(1),
        status: z.string().trim().min(1),
        stack: z.array(z.string().trim().min(1)).min(1),
        problem: z.string().trim().min(1),
        result: z.object({
          value: z.string().trim().min(1),
          label: z.string().trim().min(1),
          source: z.string().trim().min(1),
          asOf: z.string().trim().min(1).optional(),
        }),
        cover: image().optional(),
        coverAlt: z.string().trim().min(1).optional(),
        links: z.array(z.object({ label: z.string().trim().min(1), href })).default([]),
      })
      .refine((d) => !d.cover || !!d.coverAlt, { message: 'a cover image needs coverAlt', path: ['coverAlt'] }),
});

export const collections = { profile, experience, cursors, layouts, projects };
