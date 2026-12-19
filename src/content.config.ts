import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    // Short one-line card text (5-6 words); summary stays for the detail page and meta.
    tagline: z.string().optional(),
    category: z.enum(['web', 'cli', 'systems', 'uiux', 'other']).default('web'),
    status: z.enum(['featured', 'published', 'archive']).default('published'),
    bentoSpan: z.enum(['large', 'wide', 'compact']).default('compact'),
    year: z.string(),
    stack: z.array(z.string()).default([]),
    repoUrl: z.string().url().optional(),
    demoUrl: z.string().url().optional(),
    prototypeUrl: z.string().url().optional(),
    figmaEmbedUrl: z.string().url().optional(),
    coverImage: z.string().optional(),
    editorialHeroImage: z.string().optional(),
    previewImages: z.array(z.string()).optional(),
    previewLines: z.array(z.string()).optional(),
    screenFlows: z
      .array(
        z.object({
          step: z.string(),
          title: z.string(),
          description: z.string(),
          image: z.string(),
        })
      )
      .optional(),
    order: z.number().default(100),
    draft: z.boolean().default(false),
  }),
});

const writeups = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/writeups' }),
  schema: z.object({
    title: z.string(),
    event: z.string().optional(),
    category: z.enum(['Web', 'Forensics', 'Crypto', 'Pwn', 'Reverse', 'OSINT', 'Misc']),
    date: z.coerce.date(),
    summary: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, writeups };
