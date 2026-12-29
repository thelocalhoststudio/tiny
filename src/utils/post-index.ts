/**
 * Where each post lives, so a wikilink can name a post the way Obsidian does
 * (file name, path or alias) or by its title, and still land on the post's
 * real URL when that comes from a `slug` in the frontmatter.
 *
 * The loader (`content-loader.ts`) fills the index before any Markdown is
 * rendered. Astro evaluates the content config, the Markdown plugins and the
 * pages as separate module graphs, so the index is kept on `globalThis`.
 */
import { headingSlug, slugify } from './text.ts';

export type PostSource = {
  /** Path inside `posts/`, POSIX style: `_travels/_2026/dudhwa/index.md`. */
  path: string;
  slug?: unknown;
  title?: unknown;
  aliases?: unknown;
};

const KEY = Symbol.for('tiny.post-index');
const store = globalThis as unknown as Record<symbol, Map<string, PostSource> | undefined>;

let lookupCache: { source: Map<string, PostSource>; lookup: Map<string, string> } | null = null;

const isText = (v: unknown): v is string | number =>
  (typeof v === 'string' && v.trim() !== '') || typeof v === 'number';

/**
 * A post's path under `/posts/`. Must give the same result as Astro's entry
 * id passed through `getPostSlugPath()`.
 */
export function postSlugPath({ path, slug }: PostSource): string {
  const parts = path.replace(/\.mdx?$/i, '').split('/');
  if (parts.length > 1 && /^index$/i.test(parts.at(-1)!)) parts.pop();

  const last = isText(slug) ? String(slug).split('/').at(-1)! : headingSlug(parts.at(-1));
  const folders = parts.slice(0, -1).filter((p) => !p.startsWith('_')).map(slugify);
  return [...folders, slugify(last)].join('/');
}

/** Names a post answers to, strongest first. */
function postNames(post: PostSource): string[][] {
  const path = post.path.replace(/\.mdx?$/i, '');
  const folder = path.replace(/\/index$/i, '');
  const url = postSlugPath(post);
  const aliases = (Array.isArray(post.aliases) ? post.aliases : [post.aliases]).filter(isText);

  return [
    [url],
    [path, folder, `posts/${path}`, `posts/${folder}`],
    [folder.split('/').at(-1)!, url.split('/').at(-1)!],
    isText(post.title) ? [String(post.title)] : [],
    aliases.map(String),
  ];
}

/** Case- and punctuation-insensitive, but keeps folders apart. */
const nameKey = (name: string) => name.split('/').map(slugify).filter(Boolean).join('/');

/** Name -> path under `/posts/`. A stronger kind of name always wins. */
export function buildLookup(posts: Iterable<PostSource>): Map<string, string> {
  const sorted = [...posts].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const named = sorted.map((post) => ({ url: postSlugPath(post), names: postNames(post) }));
  const lookup = new Map<string, string>();

  for (let level = 0; level < 5; level++) {
    for (const { url, names } of named) {
      for (const name of names[level]!) {
        const key = nameKey(name);
        if (key && !lookup.has(key)) lookup.set(key, url);
      }
    }
  }
  return lookup;
}

export function setPostIndex(posts: Iterable<PostSource>): void {
  store[KEY] = new Map([...posts].map((post) => [post.path, post]));
}

/** Update one post, e.g. after an edit while the dev server runs. */
export function updatePostIndex(post: PostSource): void {
  const next = new Map(store[KEY]);
  next.set(post.path, post);
  store[KEY] = next;
}

/** Changes when any name or URL a wikilink could use changes. */
export function postIndexVersion(): string {
  return JSON.stringify([...buildLookup(store[KEY]?.values() ?? [])]);
}

/**
 * Path under `/posts/` for a wikilink target (without its `#heading`).
 * An unknown target falls back to its own slug, as a link to a post that
 * hasn't been written yet.
 */
export function resolvePostTarget(target: string): string {
  const source = store[KEY];
  if (source) {
    if (lookupCache?.source !== source) {
      lookupCache = { source, lookup: buildLookup(source.values()) };
    }
    const found = lookupCache.lookup.get(nameKey(target.trim().replace(/\.mdx?$/i, '')));
    if (found) return found;
  }
  return slugify(target);
}
