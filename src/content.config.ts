import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    tag: z.enum(['技术', '项目', '随笔']),
    summary: z.string(),
    wattageDemo: z.boolean().default(false),
  }),
});
export const collections = { posts };
