---
title: Content Structure & Authoring
description: Organizing content collections, frontmatter schemas, directory routing, and draft workflows.
group: Authoring
order: 3
---

Tiny organizes content using Astro Content Collections with strict schema validation. All content is stored as plain Markdown or MDX files within `src/content/`.

## Content Collections

Tiny defines four collections in `src/content.config.ts`:

| Collection | Base Directory | Routing | Purpose |
| :--- | :--- | :--- | :--- |
| `posts` | `src/content/posts/` | `/posts/[...slug]` | Articles, essays, and working notes |
| `pages` | `src/content/pages/` | `/[...slug]` | Top-level static pages (`about`, `colophon`, `now`) |
| `docs` | `src/content/docs/` | `/docs/[...slug]` | User documentation and technical guides |
| `site` | `src/content/site/` | Internal | Global vault configuration override (`config.md`) and optional style overrides (`custom.css`) |

## Post Frontmatter Schema

Posts accept the following YAML frontmatter properties:

```yaml
---
title: Autumn in Kyoto
description: Reflections on photography and light.
published: 2025-11-12
updated: 2025-11-15
cover: "[[posts/kyoto/attachments/maples.jpg]]"
draft: false
tags:
  - photography
  - travel
meta:
  topic: Photography
---
```

### Supported Fields

- `title` *(required, string)*: The title of the post.
- `published` *(required, date)*: The initial publication date (`YYYY-MM-DD`). Used for chronological sorting and year navigation.
- `description` *(optional, string)*: Short summary used in post indexes, search excerpts, and Open Graph metadata.
- `updated` *(optional, date)*: Date of the most recent revision. Displayed alongside the publication date when present. Post order always follows `published`, so updating a post doesn't move it up the lists.
- `cover` *(optional, string)*: Image shown under the title on the post's own page. Lists, browse pages, search and RSS never show it, and focus mode leaves it out. A `.md` post that already has the same image in its text shows it there only. Write it as Obsidian does (`"[[posts/kyoto/attachments/maples.jpg]]"`), as a path from the content folder or from the post, as a file name inside the post's `attachments/`, or as a URL. If the file is missing, the build warns and the post appears without a cover.
- `draft` *(optional, boolean, default: `false`)*: When set to `true`, excludes the entry from production builds and RSS feeds.
- `tags` *(optional, array of strings)*: Taxonomy tags. Tags must contain letters only, in any script (`travel`, `road-trips`, `किल्ले`), optionally joined by hyphens, and are automatically converted to lowercase.
- `lang` *(optional, string)*: Language of the post as a BCP 47 tag (`mr`, `en-GB`). Set on the post's `<article lang>`, so screen readers, hyphenation and fonts treat it correctly; the page itself keeps the site `locale`. Also accepted on pages.
- `format` *(optional, string)*: Presentation hint such as `card`. Tiny renders every post the same way and only exposes the value as `data-format` on the post's `<article>`, so a theme variant can style that format from its own CSS.
- `focus` *(optional, boolean, default `false`)*: Focus mode for short notes. The post page shows only the title, the body at a slightly larger size, one line with the date and a credit (the site's domain, or `ui.focusCredit`), and the Newer/Older links. Breadcrumbs, reading time, word count, tags, the table of contents and backlinks are left out, so the note reads, and screenshots, cleanly. Lists, browse pages, search and RSS treat it like any other post. The build warns when a focus post runs past about 150 words.
- `meta` *(optional, record)*: Extension point for custom Browse dimensions (e.g. `topic: Photography`). Each value is text, a number, `true`/`false` or a date, or a list of them, so Obsidian's Number, Checkbox and Date properties work unquoted. Tiny stores them as text (dates as `YYYY-MM-DD`) and sorts a dimension's values numerically where they hold numbers, so `2` comes before `10`. Nested objects aren't allowed.

## Pages and Docs Schema

### Pages (`src/content/pages/`)

Static pages provide standalone routes like `/about` or `/colophon`:

```yaml
---
title: About
description: Who is behind this site.
updated: 2026-08-15
---
```

### Docs (`src/content/docs/`)

Documentation entries are structured into groups with explicit ordering:

```yaml
---
title: Getting Started
description: Installation and quick setup instructions.
group: Guide
order: 1
---
```

- `group` *(optional, string, default: `"General"`)*: The section grouping displayed on `/docs`.
- `order` *(optional, number, default: `0`)*: Integer controlling display sequence within and across groups.

## URL Slug Generation and Directory Organization

Posts support nested subdirectories:

- `src/content/posts/first-post.md` &rarr; `/posts/first-post`
- `src/content/posts/essays/deep-work.md` &rarr; `/posts/essays/deep-work`
- `src/content/posts/journal/index.md` &rarr; `/posts/journal`

### Hidden Folders

Directory segments beginning with an underscore `_` are ignored when generating URL slugs:

- `src/content/posts/_notebook/quick-thought.md` &rarr; `/posts/quick-thought`

This allows you to organize files in private vaults without affecting public URLs.

## Draft Workflow

To keep work-in-progress notes in your repository without publishing them:

```yaml
---
title: Thoughts in Progress
published: 2026-11-16
draft: true
---
```

When building for production (`pnpm build`), all entries with `draft: true` are filtered out from pages, search indices, RSS feeds, and sitemaps.
