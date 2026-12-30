import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { postLoader } from './post-loader';

const posts = defineCollection({
  loader: postLoader,
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    tag: z.enum(['技术', '项目', '随笔']),
    summary: z.string(),
    wattageDemo: z.boolean().default(false),
  }),
});
export const collections = { posts };
