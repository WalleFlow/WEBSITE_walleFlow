import { z } from 'zod';
import { localeSchema, markdownSchema, text } from './common';

const slug = z
  .string()
  .max(120)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

/** A published article as the site consumes it. */
export const postSchema = z.object({
  translationKey: text(100),
  locale: localeSchema,
  slug,
  title: text(200),
  excerpt: z.string().max(500),
  bodyMd: markdownSchema,
  coverPath: z.string().max(500).nullable(),
  coverAlt: z.string().max(300).nullable(),
  tags: z.array(z.string().max(60)).max(20),
  authorName: text(120),
  publishedAt: z.string().min(1),
  seoTitle: z.string().max(70).nullable(),
  seoDescription: z.string().max(200).nullable(),
  ogImagePath: z.string().max(500).nullable(),
});
export type Post = z.infer<typeof postSchema>;
/** List item: everything but the body. */
export type PostSummary = Omit<Post, 'bodyMd'>;

/** Shape of `src/content/defaults/posts/index.json` (draft articles for the seed). */
export const postIndexSchema = z
  .array(
    z.object({
      translationKey: text(100),
      locale: localeSchema,
      slug,
      file: z.string().regex(/^(en|es)\/[a-z0-9-]+\.md$/),
      title: text(200),
      excerpt: z.string().max(500),
      seoTitle: z.string().max(70),
      seoDescription: z.string().max(200),
      tags: z.array(z.string().max(60)).max(20),
      authorName: text(120),
    }),
  )
  .min(1);
