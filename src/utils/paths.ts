/**
 * Content location.
 *
 * Tiny reads content from `src/content/` by default. Set `CONTENT_DIR`
 * (in `.env` or the build environment) to read it from somewhere else,
 * such as a separately cloned content repository or an Obsidian vault:
 *
 *   CONTENT_DIR=../my-vault pnpm dev
 *
 * The directory must contain the same collection folders as
 * `src/content/` (`posts/`, `pages/`, `site/`, and optionally `docs/`).
 * Relative paths resolve from the project root.
 */
import { realpathSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';

const toPosix = (p: string) => p.split(sep).join('/');

const rawContentDir =
  (typeof process !== 'undefined' && process.env?.CONTENT_DIR?.trim()) || 'src/content';

/** Content directory as configured (relative or absolute), no trailing slash. */
export const CONTENT_DIR = rawContentDir.replace(/[\\/]+$/, '');

function realOrResolved(p: string): string {
  try {
    return realpathSync(p);
  } catch {
    return resolve(p);
  }
}

/**
 * Absolute, POSIX-style path to the content directory, with symlinks
 * resolved: Vite reports module paths by their real location, so a
 * symlinked vault must be compared by its real path too.
 */
export const CONTENT_ROOT = toPosix(realOrResolved(CONTENT_DIR));

/** Base directory for a collection's glob loader. */
export function collectionBase(collection: string): string {
  return `${CONTENT_DIR}/${collection}`;
}

/**
 * Prefix of a collection's `entry.filePath` values. Astro reports
 * `filePath` relative to the project root, so this is computed the same way.
 */
function collectionFilePrefix(collection: string): string {
  return `${toPosix(relative(process.cwd(), resolve(CONTENT_DIR, collection)))}/`;
}

export const POSTS_PATH = collectionFilePrefix('posts');
export const PAGES_PATH = collectionFilePrefix('pages');
export const DOCS_PATH = collectionFilePrefix('docs');
