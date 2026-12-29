import { dirname, resolve } from 'node:path';
import { getAssetPath } from './url.ts';
import { slugify, countWords, readingMinutes } from './text.ts';
import { linkedIds } from '../plugins/satteri-note-links.ts';
import type { Post, Page } from '../types.ts';

import { POSTS_PATH, PAGES_PATH } from './paths.ts';

export { POSTS_PATH, PAGES_PATH };

let postsCache: Post[] | null = null;
let pagesCache: Page[] | null = null;
let inboundLinksIndex: Map<string, Post[]> | null = null;

// ── Posts ──────────────────────────────────────────────────────────────────────

function isVisiblePost(post: Post): boolean {
  // Show everything in development
  if (import.meta.env.DEV) {
    return true;
  }

  const isDraft = post.data.draft;

  const isFuturePost =
    new Date(post.data.published).getTime() >
    Date.now();

  return !isDraft && !isFuturePost;
}

/**
 * Newest first by `published`. Lists show the published date, so sorting
 * by it keeps the visible order and the dates in agreement; an `updated`
 * date no longer moves an older post above newer ones.
 */
function sortPosts(posts: Post[]): Post[] {
  return posts.sort(
    (a, b) => new Date(b.data.published).getTime() - new Date(a.data.published).getTime(),
  );
}

export async function getAllPosts(): Promise<Post[]> {
  if (postsCache) {
    return postsCache;
  }

  const { getCollection } = await import('astro:content');
  const posts = await getCollection(
    'posts',
    isVisiblePost,
  );

  postsCache = sortPosts(posts);

  return postsCache;
}

/**
 * Remove hidden folders and normalize directory segments.
 */
export function getPostPathSegments(
  filePath?: string,
): string[] {
  if (!filePath) {
    return [];
  }

  const parts = filePath.replace(POSTS_PATH, '').split('/').filter(Boolean);
  const isIndexFile = /^index\.(md|mdx)$/i.test(parts.at(-1) ?? '');
  const dropCount = isIndexFile ? 2 : 1;

  return parts
    .slice(0, parts.length - dropCount)
    .filter((segment) => !segment.startsWith('_'))
    .map((s) => slugify(s));
}

/** Word count past which a focus-mode post probably wants the normal layout. */
export const FOCUS_WORD_LIMIT = 150;

export type PostView = {
  focus: boolean;
  cover: boolean;
  breadcrumbs: boolean;
  stats: boolean;
  tags: boolean;
  toc: boolean;
  backlinks: boolean;
};

/**
 * Which parts a post page shows. Focus mode (`focus: true`) keeps only the
 * title, the body, one date-and-credit line and the adjacent links, so a
 * short note reads, and screenshots, cleanly. Features switched off in
 * config stay off either way.
 */
export function getPostView(
  data: { focus?: boolean },
  features: { toc?: boolean; backlinks?: boolean } = {},
): PostView {
  const focus = data.focus === true;
  return {
    focus,
    cover: !focus,
    breadcrumbs: !focus,
    stats: !focus,
    tags: !focus,
    toc: !focus && features.toc !== false,
    backlinks: !focus && features.backlinks !== false,
  };
}

/**
 * Whether the post's text already shows its cover, so the page doesn't show
 * the same image twice. Compares files, not names: `cover` is an imported
 * image (or a URL), and `rendered` lists the images Astro found in the text.
 * MDX posts have no such list, so their cover always shows.
 */
export function isCoverInBody(
  cover: string | object | undefined,
  rendered: { html?: string; metadata?: Record<string, any> } | undefined,
  filePath: string | undefined,
): boolean {
  if (!cover || !rendered) return false;
  if (typeof cover === 'string') {
    return rendered.html?.includes(`src="${cover.replace(/&/g, '&amp;')}"`) ?? false;
  }

  const file = (cover as { fsPath?: string }).fsPath;
  const images: string[] = rendered.metadata?.localImagePaths ?? [];
  if (!file || !filePath) return false;
  return images.some((path) => resolve(dirname(filePath), path) === resolve(file));
}

/**
 * The post's top-level folder under posts/, as a slug, for theme hooks
 * (`data-section` on the article). Underscore folders count too, without
 * the underscore: `_notebook/idea.md` -> `notebook`. Files directly in
 * posts/ have no section (undefined).
 */
export function getPostSection(filePath?: string): string | undefined {
  if (!filePath) return undefined;

  const parts = filePath.replace(POSTS_PATH, '').split('/').filter(Boolean);
  if (parts.length < 2) return undefined;

  return slugify(parts[0].replace(/^_+/, '')) || undefined;
}

/**
 * Get the final slug segment from Astro content entry ID.
 */
export function getPostSlugSegment(id: string): string {
  const segments = id.split('/');
  return segments.at(-1) ?? id;
}

/**
 * Generate nested slug path from file structure.
 */
export function getPostSlugPath(
  id: string,
  filePath?: string,
): string {
  const segments = getPostPathSegments(filePath);
  const slug = slugify(getPostSlugSegment(id));

  return segments.length > 0
    ? [...segments, slug].join('/')
    : slug;
}

/**
 * Full post URL.
 */
export function getPostUrl(
  id: string,
  filePath?: string,
): string {
  return getAssetPath(
    `posts/${getPostSlugPath(id, filePath)}`,
  );
}

/**
 * Splits posts into [year, posts] groups by `published`, keeping the order
 * the posts arrive in: newest-first lists give newest-first years, and an
 * oldest-first series gives oldest-first years.
 */
export function groupPostsByYear<T extends { data: { published: Date } }>(
  entries: T[],
): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const entry of entries) {
    const year = String(new Date(entry.data.published).getFullYear());
    const group = groups.get(year);
    if (group) group.push(entry);
    else groups.set(year, [entry]);
  }
  return [...groups.entries()];
}

export function getPostsGroupedByYear(
  entries: Post[],
): [string, Post[]][] {
  const grouped = entries.reduce<Record<string, Post[]>>((acc, entry) => {
    const year = entry.data.published.getFullYear().toString();
    (acc[year] ??= []).push(entry);
    return acc;
  }, {});

  for (const year in grouped) {
    grouped[year].sort(
      (a, b) => b.data.published.valueOf() - a.data.published.valueOf(),
    );
  }

  return Object.entries(grouped).sort(
    ([a], [b]) => Number(b) - Number(a),
  );
}

/**
 * Get word count and estimated reading time for a post.
 */
export function getPostStats(post: Post): { words: number; readingMinutes: number } {
  const body = post.body ?? '';
  const words = countWords(body);
  const minutes = readingMinutes(words);
  return { words, readingMinutes: minutes };
}

/**
 * Compute or retrieve inbound links (backlinks) index across all posts.
 */
export async function getInboundLinksIndex(): Promise<Map<string, Post[]>> {
  if (inboundLinksIndex) {
    return inboundLinksIndex;
  }

  const posts = await getAllPosts();
  const index = new Map<string, Post[]>();

  for (const sourcePost of posts) {
    if (!sourcePost.body) continue;
    const targets = linkedIds(sourcePost.body);

    for (const target of targets) {
      const list = index.get(target) ?? [];
      list.push(sourcePost);
      index.set(target, list);
    }
  }

  inboundLinksIndex = index;
  return inboundLinksIndex;
}

/**
 * Get all posts linking to a given post.
 */
export async function getInboundLinks(targetPost: Post): Promise<Post[]> {
  const index = await getInboundLinksIndex();
  const slug = getPostSlugPath(targetPost.id, targetPost.filePath);
  const segment = getPostSlugSegment(targetPost.id);
  const titleSlug = slugify(targetPost.data.title);

  // Check matching by nested slug, segment, or title slug
  const matched = new Set<Post>();
  for (const key of [slug, segment, titleSlug, targetPost.id]) {
    const found = index.get(key);
    if (found) {
      for (const p of found) {
        if (p.id !== targetPost.id) matched.add(p);
      }
    }
  }

  return [...matched];
}

/**
 * Fast synchronous count of inbound links for a post using a pre-fetched index.
 */
export function getInboundLinksCount(targetPost: Post, index: Map<string, Post[]>): number {
  const slug = getPostSlugPath(targetPost.id, targetPost.filePath);
  const segment = getPostSlugSegment(targetPost.id);
  const titleSlug = slugify(targetPost.data.title);

  const matched = new Set<string>();
  for (const key of [slug, segment, titleSlug, targetPost.id]) {
    const found = index.get(key);
    if (found) {
      for (const p of found) {
        if (p.id !== targetPost.id) matched.add(p.id);
      }
    }
  }

  return matched.size;
}

/**
 * Get chronological previous and next posts (older and newer).
 */
export function getAdjacentPosts(
  currentPost: Post,
  allPosts: Post[],
): { prev?: Post; next?: Post } {
  const currentIndex = allPosts.findIndex((p) => p.id === currentPost.id);
  if (currentIndex === -1) return {};

  // allPosts is sorted newest first.
  // Next in time (newer) is at index - 1.
  // Prev in time (older) is at index + 1.
  const next = currentIndex > 0 ? allPosts[currentIndex - 1] : undefined;
  const prev = currentIndex < allPosts.length - 1 ? allPosts[currentIndex + 1] : undefined;

  return { prev, next };
}

// ── Pages ──────────────────────────────────────────────────────────────────────

function sortPages(pages: Page[]): Page[] {
  return pages.sort((a, b) => {
    const aDate = new Date(a.data.updated ?? 0).getTime();
    const bDate = new Date(b.data.updated ?? 0).getTime();
    return bDate - aDate;
  });
}

export async function getAllPages(): Promise<Page[]> {
  if (pagesCache) {
    return pagesCache;
  }

  const { getCollection } = await import('astro:content');
  const pages = await getCollection('pages');
  pagesCache = sortPages(pages);

  return pagesCache;
}

export function getPagePathSegments(
  filePath?: string,
): string[] {
  if (!filePath) {
    return [];
  }

  const parts = filePath.replace(PAGES_PATH, '').split('/').filter(Boolean);
  const isIndexFile = /^index\.(md|mdx)$/i.test(parts.at(-1) ?? '');
  const dropCount = isIndexFile ? 2 : 1;

  return parts
    .slice(0, parts.length - dropCount)
    .filter((segment) => !segment.startsWith('_'))
    .map((s) => slugify(s));
}

export function getPageSlugPath(
  id: string,
  filePath?: string,
): string {
  const segments = getPagePathSegments(filePath);
  const slug = slugify(getPostSlugSegment(id));

  return segments.length > 0
    ? [...segments, slug].join('/')
    : slug;
}

/**
 * Full page URL — pages are served at the root (no /pages/ prefix).
 */
export function getPageUrl(
  id: string,
  filePath?: string,
): string {
  return getAssetPath(getPageSlugPath(id, filePath));
}
