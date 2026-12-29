/**
 * Astro's glob loader, plus what Obsidian-style frontmatter needs: an index
 * of post names for wikilinks, and `cover` paths Astro can import.
 */
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { glob, type Loader, type LoaderContext } from 'astro/loaders';

import { resolveVaultImageUrl } from '../plugins/satteri-gallery.ts';
import { collectionBase } from './paths.ts';
import { postIndexVersion, setPostIndex, updatePostIndex, type PostSource } from './post-index.ts';

const toPosix = (p: string) => p.replace(/\\/g, '/');

/** Read every post's frontmatter with the parser Astro uses for that file type. */
async function indexPosts(entryTypes: Map<string, any>): Promise<void> {
  const base = resolve(collectionBase('posts'));
  const files = existsSync(base) ? await readdir(base, { recursive: true }) : [];

  const posts = await Promise.all(
    files
      .map(toPosix)
      .filter((path) => /\.mdx?$/.test(path) && !/(^|\/)\./.test(path))
      .map(async (path): Promise<PostSource> => {
        const file = resolve(base, path);
        const type = entryTypes.get(path.slice(path.lastIndexOf('.')));
        try {
          const contents = await readFile(file, 'utf8');
          const { data } = await type.getEntryInfo({ contents, fileUrl: pathToFileURL(file) });
          return { path, slug: data.slug, title: data.title, aliases: data.aliases };
        } catch {
          return { path }; // Astro reports the broken frontmatter itself.
        }
      }),
  );
  setPostIndex(posts);
}

/**
 * Turn a `cover` value into something the schema's `image()` accepts: a path
 * relative to the post. Takes `[[path]]`, `![[path]]`, a vault path, a path
 * relative to the post, or a bare file name in `attachments/`. URLs and
 * `/public` paths pass through. Returns undefined for an empty value or a
 * missing file, so a bad cover never fails the build.
 */
export function resolveCover(value: unknown, filePath: string): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cover = value.trim().replace(/^!?\[\[([^\]|]+)(?:\|[^\]]*)?\]\]$/, '$1').trim();
  if (!cover) return undefined;
  if (/^(https?:\/\/|\/)/i.test(cover)) return cover;

  const file = resolve(filePath);
  const candidates = [resolveVaultImageUrl(cover, pathToFileURL(file)), `./${cover}`];
  const found = candidates.find((path) => existsSync(resolve(dirname(file), path)));
  if (!found) console.warn(`[tiny] cover not found, leaving it out: ${cover} (${filePath})`);
  return found;
}

export function contentLoader(collection: string): Loader {
  const base = collectionBase(collection);
  const inner = glob({ pattern: '**/*.{md,mdx}', base });

  return {
    ...inner,
    name: 'tiny-content-loader',
    load: async (ctx: LoaderContext) => {
      await indexPosts((ctx as any).entryTypes);

      return inner.load({
        ...ctx,
        // Rendered Markdown is cached by digest. Links depend on other posts'
        // names too, so a renamed post has to refresh the posts linking to it.
        generateDigest: (data) =>
          ctx.generateDigest(
            `${typeof data === 'string' ? data : JSON.stringify(data)}\n${postIndexVersion()}`,
          ),
        parseData: (props) => {
          if (collection !== 'posts' || !props.filePath) return ctx.parseData(props);

          const { cover, ...data } = props.data as Record<string, unknown>;
          const path = toPosix(props.filePath).slice(toPosix(resolve(base)).length + 1);
          updatePostIndex({ path, slug: data.slug, title: data.title, aliases: data.aliases });

          const resolved = resolveCover(cover, props.filePath);
          return ctx.parseData({
            ...props,
            data: (resolved ? { ...data, cover: resolved } : data) as typeof props.data,
          });
        },
      });
    },
  };
}
