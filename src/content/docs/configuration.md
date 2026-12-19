---
title: Configuration
description: Customizing site metadata, navigation, SEO, theme, features, and browse taxonomy.
group: Guide
order: 2
---

## Overview

Tiny 2027 separates configuration into clear, modular domains while maintaining 100% backward compatibility with existing configurations.

Configuration can be set globally in `src/site.config.ts` (theme defaults) or customized in your vault note at `src/content/site/config.md`. Styles are overridden in `src/content/site/custom.css`; see [Custom CSS](#custom-css).

## Configuration Domains

### 1. Site Identity

Basic site and author metadata:

```yaml
title: Tiny
description: A minimalist, content-first publishing theme for Astro.
locale: en
author:
  name: Your Name
  url: https://example.com
  avatar: /images/avatar.svg
```

### 2. Navigation

Header, footer, and social links:

```yaml
headerLinks:
  - label: Blog
    url: /posts
  - label: Browse
    url: /browse
  - label: Docs
    url: /docs
  - label: Search
    url: /search
  - label: About
    url: /about

footerLinks:
  - label: Now
    url: /now
  - label: Colophon
    url: /colophon
  - label: RSS
    url: /rss.xml

socialLinks:
  - label: Mastodon
    url: https://mastodon.social
  - label: GitHub
    url: https://github.com/thelocalhoststudio/tiny

footerCredits: Built with Tiny
```

### 3. Browse Engine

Multi-dimensional taxonomy indexing:

```yaml
browse:
  dimensions:
    - key: tags
      slug: tags
      label: Tags
    - key: published
      slug: years
      label: Years
    - key: topic
      slug: topics
      label: Topics
```

Each dimension can set `sort` for the order of posts on its value pages. The default, `desc`, lists newest first like the rest of the site. `asc` lists oldest first by `published`, which suits reading-order keys such as a series:

```yaml
    - key: series
      slug: series
      label: Series
      sort: asc
```

A post then joins a series through `meta`, and its place in the series follows its publish date:

```yaml
meta:
  series: Sahyadri Forts
```

A value page (`/browse/tags/forts`, `/browse/series/sahyadri-forts`) groups its posts under year headings, with a jump-to-year bar when they span more than one year, in the same order as the list: a series runs oldest year first. Year pages (`/browse/years/2024`) and the home page's recent list are shown ungrouped, with full dates. The bar's screen-reader label is `ui.jumpToYear`.

### 4. SEO

Open Graph, Twitter cards, and title templating:

```yaml
seo:
  siteUrl: https://example.com
  defaultOgImage: /images/og-default.png
  titleTemplate: "%s | %s"
  twitterHandle: ""
```

### 5. Theme

Control theme availability and initial mode:

```yaml
theme:
  enabled: true
  default: system # 'system' | 'light' | 'dark'
```

### 6. Features

Feature switches for optional components and capabilities:

```yaml
features:
  sourceGutter: true # Markdown source gutter
  backlinks: true    # Inbound reference discovery & badges
  math: true         # KaTeX build-time math
  search: true       # Static search indexing
  docs: true         # Documentation section
  toc: true          # Table of Contents
```

### 7. Search

Control search availability:

```yaml
search:
  enabled: true
```

### 8. Analytics

Privacy-respecting, zero-cookie analytics (disabled by default):

```yaml
analytics:
  provider: null # 'plausible' | 'fathom' | 'umami' | null
  id: ""
  host: ""       # Optional custom proxy host
```

When `provider` is `null` or omitted, zero tracking scripts are emitted.

### 9. UI Text

Centralized user interface strings:

```yaml
ui:
  skipToContent: Skip to content
  older: Older
  newer: Newer
  search: Search
  notFound: Page not found
  backHome: Go back home
  tableOfContents: Table of Contents   # screen-reader name of the contents block
  contents: Contents                   # its visible heading
  inboundReferences: Inbound References
  mainNavigation: Main Navigation      # screen-reader names of navigation regions
  footerNavigation: Footer navigation
  externalLinks: External links
  breadcrumb: Breadcrumb
  adjacentPosts: Adjacent Posts
  # focusCredit: amitkul.in           # after the date on focus-mode posts; defaults to the site's domain, "" hides it
  # breadcrumbRoot: notes              # first breadcrumb segment on posts
  writing: Writing
  allPosts: All posts
  jumpToYear: Jump to year
```

## Fonts for Other Scripts

Geist covers Latin, Greek and Cyrillic. For any other script the browser falls back to a system font. To choose that font yourself, load it (for example with an `@font-face` rule) and set the script hooks on `:root`:

```css
:root {
  --font-script-sans: "Mukta", "Noto Sans Devanagari";
  --font-script-mono: "Noto Sans Mono";
}
```

Geist stays first in the stack, so Latin text is unchanged; the script fonts only supply glyphs Geist doesn't have. Set the hooks on `:root`, not on a nested element, because `--font-sans` and `--font-mono` are resolved there.

## Custom CSS

Put a `custom.css` next to `config.md` (in `site/`, inside the content directory) and Tiny adds it to every page, after its own styles. No build step or JavaScript is involved: the file is read when the site builds.

All of Tiny's CSS sits in a cascade layer named `tiny`, and `custom.css` is not in a layer, so your rules always win, whatever the selector or load order. You never need `!important`.

```css
/* site/custom.css */

/* A Devanagari font for Marathi and Hindi text (Geist stays first). */
@import url("https://fonts.googleapis.com/css2?family=Mukta:wght@400;500;600&display=swap");
:root {
  --font-script-sans: "Mukta";
}

/* Your own accent colour, for light and dark. */
:root {
  --primary: light-dark(#1f5f8b, #7fb3d9);
}

/* Larger text for focus-mode notes. */
article[data-focus] .content-body {
  font-size: var(--text-xl);
}
```

Keep `@import` lines at the very top of the file. Changes show up on the next build (restart `pnpm dev` while editing).

## How Configuration Merging Works

- **Deep Merge on Object Domains**: Settings in `author`, `seo`, `theme`, `features`, `search`, `analytics`, and `ui` merge deeply. Overriding a single property (e.g. `theme.default: dark`) preserves all sibling defaults.
- **Full Replacement on Arrays**: Lists (`headerLinks`, `footerLinks`, `socialLinks`, `browse.dimensions`) are replaced entirely to provide full control over item ordering.
- **Backward Compatibility**: Existing configuration files without the new domains continue to run without any modification.
