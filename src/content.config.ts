import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    metaTitle: z.string().max(60).optional(),
    description: z.string().optional(),
    pubDate: z.coerce.date(),
    // Set when a post's content is meaningfully revised (not for link or title tweaks).
    updatedDate: z.coerce.date().optional(),
    author: z.string().optional(),
    featuredImage: z.string().optional(),
    oldUrl: z.string().optional(),
    draft: z.boolean().optional().default(false),
  }),
});

// Spanish translations of blog posts. Each file is linked to its English post by `translationOf` (the English slug).
// `sourceHash` records which version of the English post was translated (see scripts/i18n/status.mjs).
const blogEs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog-es' }),
  schema: z.object({
    title: z.string(),
    metaTitle: z.string().max(70).optional(),
    metaDescription: z.string().max(170).optional(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    translatedDate: z.coerce.date(),
    translationOf: z.string(),
    sourceHash: z.string(),
    reviewStatus: z.enum(['draft', 'reviewed', 'legal-review-required']).default('draft'),
    author: z.string().optional(),
    featuredImage: z.string().optional(),
    featuredImageAlt: z.string().optional(),
    draft: z.boolean().optional().default(false),
  }),
});

export const collections = { blog, blogEs };
