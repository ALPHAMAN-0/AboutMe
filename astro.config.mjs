import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// `site` sets canonical and Open Graph URLs. It is the Vercel production address until the owner
// chooses a domain (PLAN.md Q6).
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://aboutme-alphaman-0.vercel.app',
  trailingSlash: 'always',
  integrations: [mdx()],
});
