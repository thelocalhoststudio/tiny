import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

import { contentLoader } from './utils/content-loader.ts';
import { collectionBase } from './utils/paths.ts';
import { metaText } from './utils/text.ts';

// Paths are configurable through CONTENT_DIR — see src/utils/paths.ts.
export { POSTS_PATH, PAGES_PATH, DOCS_PATH } from './utils/paths.ts';

function removeDupsAndLowerCase(array: string[]) {
  if (!array.length) return array;
  const lowercaseItems = array.map((str) => str.toLowerCase());
  const distinctItems = new Set(lowercaseItems);
  return Array.from(distinctItems);
}

// Author-defined extension point — Template assigns no meaning to any key
// inside `meta`. See site/config.md's `browse.dimensions` for how a key
// becomes a browsable dimension. Values may be text, numbers, true/false or
// dates (or lists of them) and are stored as text; nested objects are refused.
const metaScalar = z
  .union([z.string(), z.number(), z.boolean(), z.date()])
  .transform(metaText);
const metaSchema = z
  .record(z.string(), z.union([metaScalar, z.array(metaScalar)]))
  .optional();

const posts = defineCollection({
  loader: contentLoader('posts'),
  schema: ({ image }) => z.object({
    title: z.string(),
    description: z.string().optional(),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    // Shown on the post's own page only, never in lists. The loader has
    // already turned vault paths and [[wikilinks]] into relative paths.
    cover: z.union([z.string().regex(/^(https?:\/\/|\/)/i), image()]).optional(),
    draft: z.boolean().default(false),
    lang: z.string().optional(),
    // Presentation hint for themes (e.g. "card"). Tiny only exposes it as
    // data-format on the article; variants decide what it looks like.
    format: z.string().optional(),
    // Focus mode: a short note shown with only its title, body and a
    // date-and-credit line (see getPostView in utils/content.ts).
    focus: z.boolean().default(false),
    tags: z
      .array(
        z.string().regex(
          /^[\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)*$/u,
          'Tags must contain only letters (any script), joined by hyphens.',
        ),
      )
      .transform(removeDupsAndLowerCase)
      .default([]),
    meta: metaSchema,
  }),
});

const pages = defineCollection({
  loader: contentLoader('pages'),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    updated: z.coerce.date().optional(),
    lang: z.string().optional(),
  }),
});

const docs = defineCollection({
  loader: contentLoader('docs'),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    group: z.string().default('General'),
    order: z.number().default(0),
    updated: z.coerce.date().optional(),
  }),
});

const siteConfig = defineCollection({
  loader: glob({ pattern: 'config.md', base: collectionBase('site') }),
  schema: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    locale: z.string().optional(),
    author: z
      .object({
        name: z.string(),
        url: z.string().optional(),
        avatar: z.string().optional(),
      })
      .optional(),
    headerLinks: z
      .array(
        z.object({
          label: z.string(),
          url: z.string(),
        }),
      )
      .optional(),
    footerLinks: z
      .array(
        z.object({
          label: z.string(),
          url: z.string(),
        }),
      )
      .optional(),
    socialLinks: z
      .array(
        z.object({
          label: z.string(),
          url: z.string(),
        }),
      )
      .optional(),
    footerCredits: z.string().optional(),
    browse: z
      .object({
        dimensions: z
          .array(
            z.object({
              key: z.string(),
              slug: z.string(),
              label: z.string(),
              sort: z.enum(['asc', 'desc']).optional(),
            }),
          )
          .optional(),
      })
      .optional(),
    seo: z
      .object({
        siteUrl: z.string().optional(),
        defaultOgImage: z.string().optional(),
        titleTemplate: z.string().optional(),
        twitterHandle: z.string().optional(),
      })
      .optional(),
    theme: z
      .object({
        enabled: z.boolean().optional(),
        default: z.enum(['system', 'light', 'dark']).optional(),
      })
      .optional(),
    features: z
      .object({
        sourceGutter: z.boolean().optional(),
        backlinks: z.boolean().optional(),
        math: z.boolean().optional(),
        search: z.boolean().optional(),
        docs: z.boolean().optional(),
        toc: z.boolean().optional(),
      })
      .optional(),
    search: z
      .object({
        enabled: z.boolean().optional(),
      })
      .optional(),
    analytics: z
      .object({
        provider: z.enum(['plausible', 'fathom', 'umami']).nullable().optional(),
        id: z.string().optional(),
        host: z.string().optional(),
      })
      .optional(),
    ui: z.record(z.string(), z.string()).optional(),
  }).passthrough(),
});

export const collections = { posts, pages, docs, siteConfig };
