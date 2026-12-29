# Changelog

All notable changes to **Tiny** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.6.0] - 2026-12-29

### Fixed
- **Wikilinks and `slug`**: `[[Post Title]]` now goes to the post's real URL when its frontmatter sets a `slug`. Before, the URL was made from the link text. Wikilinks can also use a post's path, file name or `aliases`, and backlinks follow the same rules.

### Added
- **Post cover**: `cover` in a post's frontmatter is shown under the title on the post's page, never in lists. It takes Obsidian's `[[path]]` form, a path, a file name in `attachments/`, or a URL. Posts that already have a `cover` will start showing it, unless the same image is already in the text.

## [0.5.2] - 2026-12-19

### Changed
- **Post lists**: every list keeps a two-column row (date beside title, tags under the title) on phones too. Before, lists with full dates stacked date, title and tags on three lines below 640px.
- **Year grouping**: browse value pages (a tag, a category, a series) now group posts under year headings with a jump-to-year bar, like `/posts`. `PostList` takes one `groupByYear` switch for both (default on); the home page and year pages turn it off and show full dates. Series keep their reading order, so their years run oldest first.

### Added
- `ui.jumpToYear` label for the year bar.

### Docs
- Configuration: how value pages, year pages and the home list are grouped.

## [0.5.1] - 2026-12-18

### Fixed
- **Meta values**: `meta` now accepts numbers, `true`/`false` and dates as well as text, alone or in lists, so Obsidian's Number, Checkbox and Date properties no longer fail the build. They are stored as text, dates as `YYYY-MM-DD`. Nested objects are still refused.
- **Browse order**: dimension values sort numerically, so `2` comes before `10` and `Day 9` before `Day 10`.

## [0.5.0] - 2026-12-18

### Added
- **Custom CSS**: a `site/custom.css` next to `site/config.md` is added to every page after Tiny's styles, read when the site builds.

### Changed
- **Cascade layer**: all of Tiny's CSS, including component styles, now lives in `@layer tiny`, so site CSS overrides it without `!important`. KaTeX's stylesheet is imported from the layout instead of from `global.css`.

## [0.4.0] - 2026-12-18

### Added
- **Focus mode** for short notes: `focus: true` shows only the title, the body at a slightly larger size, one date-and-credit line and the Newer/Older links. The credit defaults to the site's domain and can be changed with `ui.focusCredit`. The build warns when a focus post runs past about 150 words. A demo note, "Four steps", shows it.

## [0.3.0] - 2026-12-18

### Added
- **Content in any script**: slugs, tags, browse values and wikilinks keep letters from every script, so Marathi, Hindi, Japanese or Greek titles and tags get working URLs (`/posts/सह्याद्रीतली-पहाट`). ASCII and accented Latin slugs are unchanged.
- **Per-post language**: optional `lang` on posts and pages, set on `<article lang>` and used for structured-data `inLanguage`. The RSS feed now declares its `<language>`.
- **Fonts for other scripts**: `--font-script-sans` and `--font-script-mono` add fallback fonts after Geist (for example a Devanagari font) without replacing it.
- **External content directory**: the `CONTENT_DIR` environment variable reads content from a vault or a separately cloned content repository. The default is still `src/content`.
- **Browse sort order**: each browse dimension can set `sort: asc` to list its posts oldest first, for series and other reading-order keys kept in `meta`.
- **Theme hooks**: post articles carry `data-section` (top-level folder) and `data-format` (new optional `format` field), so variants can restyle sections and formats from their own CSS.
- **Configurable interface labels**: `ui` now covers the contents block, navigation regions, breadcrumb, adjacent posts and the breadcrumb root.
- **Marathi demo post** showing Unicode URLs, tags, `lang` and a cross-language wikilink.
- **Test workflow**: GitHub Actions runs `pnpm test` and a build on pull requests and on pushes to `main`.

### Changed
- **Post order follows `published`** everywhere (lists, adjacent links, RSS). An `updated` date is still shown but no longer moves a post above newer ones.
- **Light-mode colours** for muted text, links and the tip, warning and abstract callouts are slightly darker, so all text meets WCAG AA 4.5:1. Dark mode is unchanged.
- **Colour tokens** are each defined once with `light-dark()`, and the theme is chosen by `color-scheme`. Browsers from before 2024 show unthemed default colours.
- **Font sizes** use a ten-step `--text-*` scale. No size moved by more than 0.03rem.
- **Lightbox colours** are `--lightbox-*` tokens.
- **Client JavaScript budget** is documented as under 250 lines in total (theme, search, lightbox focus).

### Fixed
- **Screen readers** no longer announce source-gutter markers (`##`, `-`, `[!note]`, `[^1]`).
- **Gallery thumbnails** keep the image's alt text in their accessible name.
- **Lightbox keyboard support**: it is a dialog, focus moves into it on open and back to the thumbnail on close, Tab stays inside, and Escape closes it. Opening and closing remain CSS-only.
- **Theme toggle**: its accessible name includes the current mode, it is at least 24×24px, storage errors are handled, and a configured `theme.default` of light or dark can be switched back to system.
- **Skip link** referenced undefined colour tokens and had no background.
- **Search**: the result count is announced instead of the whole list, and highlighting no longer matches inside escaped entities such as `&amp;`.
- **Heading links**: `[[Post#Heading]]` anchors match Astro's heading ids, so headings with `&`, `/` or accents link correctly.
- **Table of contents** no longer lists the footnotes heading twice.
- **Devanagari and other complex scripts** are no longer letter-spaced when `lang` is set, so letter clusters stay joined.
- **Mobile list markers** such as `[^1]` no longer wrap, and paragraph-led list items keep their marker beside the text.
- **List semantics** are kept in Safari and VoiceOver where bullets are hidden, and the active header link has `aria-current`.
- **Reduced motion** is respected across the whole site.

### Removed
- Unused `.post-list__*` aliases and legacy footer classes.

## [0.1.0] - 2027-01-01

### Added
- **Native Obsidian Callouts**: Statically compiled callout engine (`satteri-callout.ts`) supporting 10 standard types (`NOTE`, `INFO`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`, `DANGER`, `SUCCESS`, `QUESTION`, `ABSTRACT`) with custom headers and nested rich Markdown. Zero client-side JavaScript.
- **Contextual Browse Breadcrumbs**: Compact, clickable breadcrumb paths above post titles (`notes / <year> / #tag`) derived dynamically from configured Browse dimensions.
- **Multi-Year Post Archive**: Chronological post archive on `/posts` grouped by publication year, featuring fixed date columns, horizontal year jumps, and inbound reference indicators.
- **Reciprocal Inbound References (Backlinks)**: Bi-directional note-linking engine computed during static generation. Displays reference counts and lists citing articles in post footers.
- **Structured Documentation Suite**: Expanded `/docs` collection covering Getting Started, Configuration, Content Structure, Markdown Guide, Wikilinks & Backlinks, and Deployment.
- **Multi-Year Demo Content**: Realistic demo articles spanning 2023 through 2026 demonstrating photography galleries, KaTeX math, callouts, and mutual cross-linking.
- **Automated Verification Suite**: Comprehensive test runner (`tests/tiny.check.ts`) covering gutter markers, KaTeX math, note links, text utilities, breadcrumbs, configuration merging, and callout rendering.

### Changed
- **Typography Standardization**: Locked theme to two self-hosted variable typefaces: Geist Sans for body text, headings, and interface; Geist Mono for dates, metadata, code blocks, and the Markdown source gutter.
- **Modular Configuration Architecture**: Restructured configuration into 9 distinct domains (Site Identity, Navigation, Browse, SEO, Theme, Features, Search, Analytics, and UI Text) with deep-merging defaults and backward compatibility.
- **Muted Blockquotes**: Restyled standard blockquotes with subtle, muted borders and secondary text colors to cleanly distinguish quotes from callouts.
- **Editorial Footer Refinement**: Restructured the footer into three balanced, accessible content zones (site attribution with optional description, internal navigation, and external social links), replacing decorative dot separators with clean CSS flex spacing, distinguishing external connections via Geist Mono, and optimizing vertical reflow for mobile devices.
- **Markdown Pipeline Ordering**: Optimized Sätteri MDAST and HAST plugin execution sequence to ensure source gutter markers (`data-md`) attach cleanly to all block elements.

### Fixed
- Resolved date column misalignment and metadata wrapping on narrow viewports in the post index.
- Refined About page avatar dimensions and aesthetic subtle tilt.
- Corrected test runner string assertion anchors and regex escape sequences.

---

## [0.0.2] - 2026-08-25

### Added
- Astro Content Collections for posts, pages, docs, and site configuration.
- Sätteri Markdown processor integration with experimental source gutter.
- Basic Wikilink resolution to `/posts/<slug>`.
- Full-text static search (`/search`) powered by `/search.json`.
- Pure CSS image lightbox and automatic gallery grouping.
- Light, Dark, and System theme toggle with localStorage persistence.
- RSS feed (`/rss.xml`) and XML sitemap generation.
