import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { markdownToHtml, type MarkdownToHtmlResult } from 'satteri';
import { sourceGutter } from '../src/plugins/satteri-gutter.ts';
import { math } from '../src/plugins/satteri-math.ts';
import { noteFileLinks, resolveFileLink, linkedIds } from '../src/plugins/satteri-note-links.ts';
import {
  countWords,
  excerpt,
  headingSlug,
  isoDate,
  metaText,
  readingMinutes,
  slugify,
} from '../src/utils/text.ts';

console.log('── Running Tiny 2027 Test Suite ──');

// 1. Source Gutter Tests
const doc = `Plain paragraph.[^why]

# Top Title

## Heading

### Smaller

> Quoted.

* star bullet
  1. nested ordered

3. third
4. fourth

---

\`\`\`js
let a;
\`\`\`

Second reference.[^a]

| a | b |
| - | - |
| 1 | 2 |

![A sketch](pic.png)

Text with ![x](inline.png) inside.

[^a]: Defined first, referenced second.
[^why]: Referenced first.
`;

const gutterHtml = (
  markdownToHtml(doc, { hastPlugins: [sourceGutter] }) as MarkdownToHtmlResult
).html;

assert.match(gutterHtml, /<p>Plain paragraph/);
assert.match(gutterHtml, /<h1 data-md="#">/);
assert.match(gutterHtml, /<h2 data-md="##">/);
assert.match(gutterHtml, /<h3 data-md="###">/);
assert.match(gutterHtml, /<blockquote data-md=">">/);
assert.match(gutterHtml, /<hr data-md="---">/);
assert.match(gutterHtml, /<pre data-md="&#x60;&#x60;&#x60;">/);
assert.match(gutterHtml, /<li data-md="-">star bullet/);
assert.match(gutterHtml, /<li data-md="1.">nested ordered/);
assert.match(gutterHtml, /<li data-md="3.">third<\/li>\s*<li data-md="4.">fourth/);
assert.match(gutterHtml, /<li id="user-content-fn-why" data-md="\[\^1\]">/);
assert.match(gutterHtml, /<li id="user-content-fn-a" data-md="\[\^2\]">/);
assert.match(gutterHtml, /<h2 class="sr-only" id="footnote-label">/);
assert.match(gutterHtml, /<div class="table-block" data-md="\|"><div class="table-scroll"><table>/);
assert.match(gutterHtml, /<p data-md="!\[\]"><img src="pic.png" alt="A sketch"><\/p>/);
assert.match(gutterHtml, /<p>Text with <img src="inline.png" alt="x"> inside.<\/p>/);
console.log('✓ source gutter: ok');

// 2. Math Plugin Tests
const mathDoc = 'A gap $g$ here.\n\n$$\nx\n$$\n';
const mathRes = (
  markdownToHtml(mathDoc, {
    features: { math: true },
    mdastPlugins: [math],
    hastPlugins: [sourceGutter],
  }) as MarkdownToHtmlResult
).html;

assert.match(mathRes, /<p>A gap <span class="katex">/);
assert.match(mathRes, /<div class="math-display" data-md="\$\$"><span class="katex-display">/);
console.log('✓ math: ok');

// 3. Note links & relative file links
assert.equal(resolveFileLink('./design-review-rules.md'), '/posts/design-review-rules');
assert.equal(resolveFileLink('../posts/travel/tokyo.md#temple'), '/posts/travel/tokyo#temple');
assert.equal(resolveFileLink('https://example.com/test.md'), null);
assert.equal(resolveFileLink('/about'), null);

const linkSample = '[a](/posts/a) [b](./b.md) [[C note]] [[a]]';
assert.deepEqual(linkedIds(linkSample), ['a', 'b', 'c-note']);

const linkedDoc = 'See [the guide](./quick-start.md#setup) and [web](https://example.com).';
const linkedHtml = (
  markdownToHtml(linkedDoc, { mdastPlugins: [noteFileLinks] }) as MarkdownToHtmlResult
).html;
assert.match(linkedHtml, /<a href="\/posts\/quick-start#setup">the guide<\/a>/);
assert.match(linkedHtml, /<a href="https:\/\/example.com">web<\/a>/);
console.log('✓ note links: ok');

// 3.1 Wikilinks name a post like Obsidian does and land on its real URL
import { buildLookup, postSlugPath, resolvePostTarget, setPostIndex } from '../src/utils/post-index.ts';
import { wikilinkResolver } from '../src/plugins/satteri.ts';
import { resolveCover } from '../src/utils/content-loader.ts';

assert.equal(resolvePostTarget('Not Indexed Yet'), 'not-indexed-yet', 'no index: slug of the text');

const indexed = [
  { path: '_travels/_2026/dudhwa/index.md', slug: 'dudhwa', title: 'Dudhwa National Park', aliases: ['Tiger trip'] },
  { path: '_travels/_2011/sudhagad/index.md', slug: 'sudhagad', title: 'सुधागड - एक यादगार ट्रेक' },
  { path: 'essays/Tools & Craft.md', title: 'On tools' },
  { path: 'a-guide.md', slug: 'guide-2026', title: 'sudhagad' },
];
assert.equal(postSlugPath(indexed[0]!), 'dudhwa');
assert.equal(postSlugPath(indexed[2]!), 'essays/tools-craft', 'same as the id from Astro');
setPostIndex(indexed);
for (const [target, url] of [
  ['dudhwa', 'dudhwa'],
  ['Dudhwa National Park', 'dudhwa'],
  ['tiger trip', 'dudhwa'],
  ['posts/_travels/_2026/dudhwa/index', 'dudhwa'],
  ['_travels/_2026/dudhwa/index.md', 'dudhwa'],
  ['सुधागड - एक यादगार ट्रेक', 'sudhagad'],
  ['Tools & Craft', 'essays/tools-craft'],
  ['a-guide', 'guide-2026'],
  ['sudhagad', 'sudhagad'], // a URL beats another post's title
  ['Someday', 'someday'],
]) {
  assert.equal(resolvePostTarget(target!), url, target);
}
assert.deepEqual(
  [...buildLookup(indexed)],
  [...buildLookup([...indexed].reverse())],
  'the order files are read in does not matter',
);

const wikiHtml = (markdownToHtml('[[Dudhwa National Park#Day 1: A glimpse|the park]] and [[Someday]]', {
  hastPlugins: [wikilinkResolver],
  features: { wikilinks: true },
}) as MarkdownToHtmlResult).html;
assert.match(wikiHtml, /<a href="\/posts\/dudhwa#day-1-a-glimpse"[^>]*>the park<\/a>/);
assert.match(wikiHtml, /href="\/posts\/someday"/);
assert.deepEqual(linkedIds('[[Dudhwa National Park]] [[tiger trip|x]]'), ['dudhwa'], 'backlinks agree');
setPostIndex([]);
console.log('✓ wikilink targets: ok');

// 3.2 Covers: vault syntax becomes a path relative to the post
const coverDir = mkdtempSync(join(tmpdir(), 'tiny-cover-'));
mkdirSync(join(coverDir, 'attachments'));
writeFileSync(join(coverDir, 'attachments', 'a b.jpg'), '');
writeFileSync(join(coverDir, 'beside.jpg'), '');
const coverPost = join(coverDir, 'index.md');
assert.equal(resolveCover('[[attachments/a b.jpg]]', coverPost), './attachments/a b.jpg');
assert.equal(resolveCover('![[a b.jpg|600]]', coverPost), './attachments/a b.jpg');
assert.equal(resolveCover('beside.jpg', coverPost), './beside.jpg');
assert.equal(resolveCover('https://example.com/x.jpg', coverPost), 'https://example.com/x.jpg');
assert.equal(resolveCover('/images/x.jpg', coverPost), '/images/x.jpg');
assert.equal(resolveCover('', coverPost), undefined);
assert.equal(resolveCover(undefined, coverPost), undefined);
const warn = console.warn;
let warned = '';
console.warn = (message: string) => { warned = message; };
assert.equal(resolveCover('gone.jpg', coverPost), undefined, 'a missing file is left out');
console.warn = warn;
assert.match(warned, /cover not found/);
rmSync(coverDir, { recursive: true });
console.log('✓ covers: ok');

// 4. Text Utilities
assert.equal(countWords('Two words.\n\n```\nnot these\n```\n\n[link](/x) here[^1]\n'), 4);
assert.equal(isoDate(new Date('2026-09-02')), '2026-09-02');
assert.equal(countWords('今日は晴れ。 Then English. \uC624\uB298\uC740 \uB9D1\uC74C'), 5 + 2 + 2);
assert.equal(readingMinutes(800, 800), 2);
assert.equal(
  excerpt('## Heading\n\n- list\n\nThe *first* [real](/x) paragraph.[^1]\n\nSecond.'),
  'The first real paragraph.',
);
assert.match(excerpt('word '.repeat(60), 40), /^(word ){6}word…$/);
console.log('✓ text utils: ok');

// 4.1 slugify: ASCII and accented Latin slugs are unchanged (no URL breakage)
assert.equal(slugify('Autumn in Kyoto'), 'autumn-in-kyoto');
assert.equal(slugify('  On Intentional Software!  '), 'on-intentional-software');
assert.equal(slugify('Tools & Craft'), 'tools-and-craft');
assert.equal(slugify('Café Crème'), 'cafe-creme');
assert.equal(slugify('Release 2.0 notes'), 'release-2-0-notes');
assert.equal(slugify('road-trips'), 'road-trips');
assert.equal(slugify(''), '');
assert.equal(slugify(undefined), '');

// 4.2 slugify: non-Latin scripts keep their letters and combining marks
assert.equal(slugify('किल्ले'), 'किल्ले');
assert.equal(slugify('राजगड किल्ला'), 'राजगड-किल्ला');
assert.equal(slugify('सह्याद्री: ट्रेक २०२६'), 'सह्याद्री-ट्रेक-२०२६');
assert.equal(slugify('Rajgad राजगड'), 'rajgad-राजगड');
assert.equal(slugify('東京の朝'), '東京の朝');
assert.equal(slugify('오늘은 맑음'), '오늘은-맑음');
assert.equal(slugify('Ελληνικά Νέα'), 'ελληνικα-νεα'); // Greek accents fold like Latin ones
console.log('✓ unicode slugify: ok');

// 4.3 headingSlug matches Astro's heading ids (github-slugger)
assert.equal(headingSlug('Headings and paragraphs'), 'headings-and-paragraphs');
assert.equal(headingSlug('Tools & Craft'), 'tools--craft');
assert.equal(headingSlug('Café Crème'), 'café-crème');
assert.equal(headingSlug('A/B testing, done right!'), 'ab-testing-done-right');
assert.equal(headingSlug('snake_case stays'), 'snake_case-stays');
assert.equal(headingSlug('धुक्यातली वाट'), 'धुक्यातली-वाट');
assert.equal(headingSlug('  Trimmed  '), 'trimmed');
console.log('✓ heading slugs: ok');

// 5. Contextual Browse Breadcrumbs
import { getPostBreadcrumbs } from '../src/utils/browse.ts';

const mockPost = {
  id: 'test-post',
  filePath: 'src/content/posts/test-post.md',
  data: {
    title: 'A quiet morning in the mountains',
    published: new Date('2026-11-16'),
    tags: ['photography', 'travel'],
    meta: {
      topic: 'Outdoors',
    },
  },
} as any;

const mockConfig = {
  title: 'Test',
  description: 'Test',
  headerLinks: [{ label: 'Notes', url: '/posts' }],
  browse: {
    dimensions: [
      { key: 'tags', slug: 'tags', label: 'Tags' },
      { key: 'published', slug: 'years', label: 'Years' },
      { key: 'topic', slug: 'topics', label: 'Topics' },
    ],
  },
} as any;

const crumbs = getPostBreadcrumbs(mockPost, mockConfig);
assert.equal(crumbs.length, 4); // [notes], [outdoors], [2026], [#photography, #travel]
assert.deepEqual(crumbs[0], [{ label: 'notes', href: '/posts' }]);
assert.deepEqual(crumbs[1], [{ label: 'outdoors', href: '/browse/topics/outdoors' }]);
assert.deepEqual(crumbs[2], [{ label: '2026', href: '/browse/years/2026', isMono: true }]);
assert.deepEqual(crumbs[3], [
  { label: '#photography', href: '/browse/tags/photography', isTag: true, isMono: true },
  { label: '#travel', href: '/browse/tags/travel', isTag: true, isMono: true },
]);
console.log('✓ contextual breadcrumbs: ok');

// 6. Inbound Links Count
import { getInboundLinksCount } from '../src/utils/content.ts';

const mockTarget = {
  id: 'japan/tokyo-guide',
  filePath: 'src/content/posts/japan/tokyo-guide.md',
  data: {
    title: 'Tokyo Travel Guide',
  },
} as any;

const mockSource = {
  id: 'kyoto-note',
  filePath: 'src/content/posts/kyoto-note.md',
  data: { title: 'Kyoto' },
} as any;

const mockIndex = new Map<string, any[]>([
  ['tokyo-guide', [mockSource]],
]);

assert.equal(getInboundLinksCount(mockTarget, mockIndex), 1);
assert.equal(getInboundLinksCount({ id: 'other', filePath: 'other.md', data: { title: 'Other' } } as any, mockIndex), 0);

// 6.1 Post slug paths, including nested index files.
// Astro's glob loader sets `id` to the frontmatter `slug` when present,
// otherwise to the path without extension and without a trailing `/index`.
import { getPostSlugPath } from '../src/utils/content.ts';

const P = 'src/content/posts';
const slugCases: Array<[id: string, filePath: string, expected: string, why: string]> = [
  ['autumn-in-kyoto', `${P}/autumn-in-kyoto.md`, 'autumn-in-kyoto', 'flat file'],
  ['essays/deep-work', `${P}/essays/deep-work.md`, 'essays/deep-work', 'nested folder kept'],
  ['_notebook/idea', `${P}/_notebook/idea.md`, 'idea', 'underscore folder hidden'],
  ['trips/rajgad', `${P}/trips/rajgad/index.md`, 'trips/rajgad', 'index file, no slug'],
  ['rajgad', `${P}/trips/rajgad/index.md`, 'trips/rajgad', 'index file, slug equals folder: no doubling'],
  ['bhuleshwar', `${P}/_travels/_2011/bhuleshwar/index.md`, 'bhuleshwar', 'index file under hidden folders, slug equals folder'],
  ['_travels/_2011/bhuleshwar', `${P}/_travels/_2011/bhuleshwar/index.md`, 'bhuleshwar', 'index file under hidden folders, no slug'],
  ['सह्याद्रीतली-पहाट', `${P}/सह्याद्रीतली-पहाट.md`, 'सह्याद्रीतली-पहाट', 'Devanagari filename'],
];
for (const [id, filePath, expected, why] of slugCases) {
  assert.equal(getPostSlugPath(id, filePath), expected, why);
}
console.log('✓ post slug paths: ok');

// 6.1.1 Section hook for theme variants (data-section on the article)
import { getPostSection } from '../src/utils/content.ts';
assert.equal(getPostSection(`${P}/autumn-in-kyoto.md`), undefined, 'root file has no section');
assert.equal(getPostSection(`${P}/essays/deep-work.md`), 'essays');
assert.equal(getPostSection(`${P}/_notebook/idea.md`), 'notebook', 'underscore dropped');
assert.equal(getPostSection(`${P}/_travels/_2011/bhuleshwar/index.md`), 'travels');
assert.equal(getPostSection(undefined), undefined);
console.log('✓ post section: ok');

// 6.1.2 Focus mode keeps only title, body, date line and adjacent links
import { getPostView, isCoverInBody } from '../src/utils/content.ts';
assert.deepEqual(getPostView({}), { focus: false, cover: true, breadcrumbs: true, stats: true, tags: true, toc: true, backlinks: true });
assert.deepEqual(getPostView({ focus: false }, { toc: false }), { focus: false, cover: true, breadcrumbs: true, stats: true, tags: true, toc: false, backlinks: true });
assert.deepEqual(getPostView({ focus: true }), { focus: true, cover: false, breadcrumbs: false, stats: false, tags: false, toc: false, backlinks: false });
assert.deepEqual(getPostView({ focus: true }, { toc: true, backlinks: true }).toc, false, 'focus overrides enabled features');
console.log('✓ focus mode view: ok');

// 6.1.2.1 A cover already shown in the text isn't repeated
const coverImage = { src: '/_astro/a.jpg', fsPath: join(process.cwd(), 'posts/trip/attachments/a.jpg') };
const shows = (...localImagePaths: string[]) => ({ html: '', metadata: { localImagePaths } });
const tripPost = 'posts/trip/index.md';
assert.equal(isCoverInBody(coverImage, shows('./b.jpg', './attachments/a.jpg'), tripPost), true);
assert.equal(isCoverInBody({ fsPath: 'posts/trip/attachments/a.jpg' }, shows('./attachments/a.jpg'), tripPost), true, 'path from the project root');
assert.equal(isCoverInBody(coverImage, shows('../other/attachments/a.jpg'), tripPost), false, 'same name, other file');
assert.equal(isCoverInBody(coverImage, shows(), tripPost), false);
assert.equal(isCoverInBody(coverImage, undefined, tripPost), false, 'MDX has no image list');
assert.equal(isCoverInBody('https://x.com/a.jpg?w=1&h=2', { html: '<img src="https://x.com/a.jpg?w=1&amp;h=2">' }, tripPost), true);
assert.equal(isCoverInBody('/a.jpg', { html: '<img src="/b/a.jpg">' }, tripPost), false);
assert.equal(isCoverInBody(undefined, shows('./a.jpg'), tripPost), false);
console.log('✓ repeated covers: ok');

// 6.1.3 site/custom.css: optional, read from the content directory
import { loadCustomCss } from '../src/utils/custom-css.ts';
const cssRoot = mkdtempSync(join(tmpdir(), 'tiny-css-'));
assert.equal(loadCustomCss(cssRoot), '', 'missing file adds nothing');
mkdirSync(join(cssRoot, 'site'));
writeFileSync(join(cssRoot, 'site', 'custom.css'), '\n:root { --primary: #0a5; }\n/* </style> */\n');
assert.equal(loadCustomCss(cssRoot), ':root { --primary: #0a5; }\n/* <\\/style> */', 'trimmed, </style escaped');
console.log('✓ custom css: ok');

// 6.2 Per-dimension sort on browse value pages
import { sortBrowseEntries } from '../src/utils/browse.ts';

const datedPost = (id: string, published: string) =>
  ({ id, data: { title: id, published: new Date(published) } }) as any;
const newestFirst = [datedPost('part-3', '2026-03-01'), datedPost('part-1', '2026-01-01'), datedPost('part-2', '2026-02-01')];
assert.deepEqual(sortBrowseEntries(newestFirst).map((p: any) => p.id), ['part-3', 'part-1', 'part-2'], 'default keeps incoming order');
assert.deepEqual(sortBrowseEntries(newestFirst, 'desc').map((p: any) => p.id), ['part-3', 'part-1', 'part-2'], 'desc keeps incoming order');
assert.deepEqual(sortBrowseEntries(newestFirst, 'asc').map((p: any) => p.id), ['part-1', 'part-2', 'part-3'], 'asc is oldest first');
assert.deepEqual(newestFirst.map((p: any) => p.id), ['part-3', 'part-1', 'part-2'], 'input not mutated');
console.log('✓ browse sort: ok');

// Meta values: numbers, booleans and dates become text; values sort numerically
import { getBrowseValues } from '../src/utils/browse.ts';

assert.equal(metaText('Sahyadri'), 'Sahyadri');
assert.equal(metaText(3), '3');
assert.equal(metaText(2.5), '2.5');
assert.equal(metaText(true), 'true');
assert.equal(metaText(false), 'false');
assert.equal(metaText(new Date('2022-11-21')), '2022-11-21');
assert.equal(metaText(new Date('2022-11-21T08:30:00Z')), '2022-11-21T08:30:00Z');

const partPosts = [10, 2, 1, 2].map((part, i) => ({
  id: `p${i}`,
  data: { title: `P${i}`, published: new Date('2026-01-01'), tags: [], meta: { part: metaText(part) } },
})) as any;
assert.deepEqual(
  getBrowseValues(partPosts, 'part').map((v) => [v.value, v.count]),
  [['1', 1], ['2', 2], ['10', 1]],
  'numeric values sort as numbers',
);
const dayPosts = ['Day 10', 'Day 9', 'Arrival'].map((day, i) => ({
  id: `d${i}`,
  data: { title: `D${i}`, published: new Date('2026-01-01'), tags: [], meta: { day } },
})) as any;
assert.deepEqual(getBrowseValues(dayPosts, 'day').map((v) => v.value), ['Arrival', 'Day 9', 'Day 10']);
console.log('✓ meta values: ok');

// Year grouping keeps the incoming order (newest first, or oldest first for a series)
import { groupPostsByYear } from '../src/utils/content.ts';

const dated = (id: string, d: string) => ({ id, data: { published: new Date(d) } });
const newest = [dated('c', '2024-03-01'), dated('b', '2024-01-05'), dated('a', '2022-07-12')];
assert.deepEqual(
  groupPostsByYear(newest).map(([y, ps]) => [y, ps.map((p) => p.id)]),
  [['2024', ['c', 'b']], ['2022', ['a']]],
);
assert.deepEqual(
  groupPostsByYear([...newest].reverse()).map(([y, ps]) => [y, ps.map((p) => p.id)]),
  [['2022', ['a']], ['2024', ['b', 'c']]],
  'oldest-first input gives oldest-first years',
);
assert.deepEqual(groupPostsByYear([]), []);
console.log('✓ year grouping: ok');
console.log('✓ inbound links count: ok');

// 7. Configuration Architecture & Merging Tests
import { defaultConfig } from '../src/site.config.ts';
import { mergeConfig } from '../src/utils/config.ts';

// 7.1 Defaults validation
assert.equal(defaultConfig.title, 'Tiny');
assert.equal(defaultConfig.locale, 'en');
assert.equal(defaultConfig.theme?.enabled, true);
assert.equal(defaultConfig.theme?.default, 'system');
assert.equal(defaultConfig.features?.backlinks, true);
assert.equal(defaultConfig.features?.math, true);
assert.equal(defaultConfig.features?.sourceGutter, true);
assert.equal(defaultConfig.features?.search, true);
assert.equal(defaultConfig.features?.docs, true);
assert.equal(defaultConfig.features?.toc, true);
assert.equal(defaultConfig.search?.enabled, true);
assert.equal(defaultConfig.analytics?.provider, null);
assert.equal(defaultConfig.seo?.titleTemplate, '%s | %s');
assert.equal(defaultConfig.ui?.skipToContent, 'Skip to content');
assert.equal(defaultConfig.ui?.notFound, 'Page not found');

// 7.2 Partial nested configuration overrides
const partialOverride = {
  theme: { default: 'dark' as const },
  seo: { twitterHandle: '@thelocalhoststudio' },
  features: { math: false },
};
const mergedPartial = mergeConfig(defaultConfig, partialOverride);
assert.equal(mergedPartial.theme?.default, 'dark');
assert.equal(mergedPartial.theme?.enabled, true); // Retained from defaults!
assert.equal(mergedPartial.seo?.twitterHandle, '@thelocalhoststudio');
assert.equal(mergedPartial.seo?.titleTemplate, '%s | %s'); // Retained from defaults!
assert.equal(mergedPartial.features?.math, false);
assert.equal(mergedPartial.features?.backlinks, true); // Retained from defaults!
assert.equal(mergedPartial.features?.sourceGutter, true); // Retained from defaults!
assert.equal(mergedPartial.title, 'Tiny'); // Root retained!

// 7.3 Array full replacement
const arrayOverride = {
  headerLinks: [{ label: 'Custom', url: '/custom' }],
  socialLinks: [],
};
const mergedArrays = mergeConfig(defaultConfig, arrayOverride);
assert.equal(mergedArrays.headerLinks?.length, 1);
assert.equal(mergedArrays.headerLinks?.[0]?.label, 'Custom');
assert.equal(mergedArrays.socialLinks?.length, 0);

// 7.4 Author deep merge
const authorOverride = {
  author: { name: 'Alice', avatar: '/alice.png' },
};
const mergedAuthor = mergeConfig(defaultConfig, authorOverride);
assert.equal(mergedAuthor.author.name, 'Alice');
assert.equal(mergedAuthor.author.avatar, '/alice.png');

// 7.5 Full backward compatibility with legacy configuration shape
const legacyConfig = {
  title: 'My Legacy Blog',
  description: 'A legacy blog description',
  locale: 'en',
  author: {
    name: 'Old Author',
  },
  headerLinks: [
    { label: 'Home', url: '/' },
    { label: 'Notes', url: '/posts' },
  ],
  footerLinks: [
    { label: 'RSS', url: '/rss.xml' },
  ],
  socialLinks: [],
  browse: {
    dimensions: [
      { key: 'tags', slug: 'tags', label: 'Tags' },
    ],
  },
};
const mergedLegacy = mergeConfig(defaultConfig, legacyConfig as any);
assert.equal(mergedLegacy.title, 'My Legacy Blog');
assert.equal(mergedLegacy.description, 'A legacy blog description');
assert.equal(mergedLegacy.author.name, 'Old Author');
assert.equal(mergedLegacy.headerLinks?.length, 2);
assert.equal(mergedLegacy.browse?.dimensions?.length, 1);
// Ensure new domains exist with valid defaults even for legacy user config
assert.equal(mergedLegacy.theme?.enabled, true);
assert.equal(mergedLegacy.theme?.default, 'system');
assert.equal(mergedLegacy.features?.backlinks, true);
assert.equal(mergedLegacy.search?.enabled, true);
assert.equal(mergedLegacy.analytics?.provider, null);
assert.equal(mergedLegacy.ui?.skipToContent, 'Skip to content');
assert.equal(mergedLegacy.footerCredits, 'Built with Tiny');

console.log('✓ configuration architecture & merging: ok');

// 8. Native Markdown Callout Support Tests
import { callout, CALLOUT_TYPES } from '../src/plugins/satteri-callout.ts';

// 8.1 Every supported callout type renders <aside class="callout callout-<type>">
for (const type of CALLOUT_TYPES) {
  const md = `> [!${type}]\n> Content for ${type}.`;
  const html = (markdownToHtml(md, { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
  assert.match(html, new RegExp(`<aside class="callout callout-${type}" data-callout="${type}" data-md="\\[!${type}\\]">`));
  assert.match(html, new RegExp(`<div class="callout-title">\\s*${type.toUpperCase()}\\s*</div>`));
  assert.match(html, new RegExp(`<div class="callout-content">\\s*<p>Content for ${type}\\.</p>\\s*</div>`));
}

// 8.2 Uppercase and lowercase type names
const lowerHtml = (markdownToHtml('> [!note]\n> Lowercase type', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(lowerHtml, /<aside class="callout callout-note"/);
const mixedHtml = (markdownToHtml('> [!WaRnInG]\n> Mixed type', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(mixedHtml, /<aside class="callout callout-warning"/);

// 8.3 Custom titles
const customTitleHtml = (markdownToHtml('> [!TIP] Photography tip\n> Shoot in RAW.', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(customTitleHtml, /<div class="callout-title">\s*Photography tip\s*<\/div>/);
assert.match(customTitleHtml, /<p>Shoot in RAW\./);

// 8.4 Missing custom titles (defaults to uppercase type)
const defaultTitleHtml = (markdownToHtml('> [!DANGER]\n> Take care.', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(defaultTitleHtml, /<div class="callout-title">\s*DANGER\s*<\/div>/);

// 8.5 Multiple paragraphs
const multiParaHtml = (markdownToHtml('> [!INFO]\n> Paragraph 1.\n>\n> Paragraph 2.', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(multiParaHtml, /<p>Paragraph 1\.<\/p>\s*<p>Paragraph 2\.<\/p>/);

// 8.6 Bold, italic and inline code
const richInlineHtml = (markdownToHtml('> [!NOTE]\n> *Italic* and **bold** with `inline code`.', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(richInlineHtml, /<em>Italic<\/em>/);
assert.match(richInlineHtml, /<strong>bold<\/strong>/);
assert.match(richInlineHtml, /<code>inline code<\/code>/);

// 8.7 Links
const linkCalloutHtml = (markdownToHtml('> [!NOTE]\n> Visit [Tiny Home](https://example.com).', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(linkCalloutHtml, /<a href="https:\/\/example\.com">Tiny Home<\/a>/);

// 8.8 Ordered and unordered lists
const listCalloutHtml = (markdownToHtml('> [!NOTE]\n> - Bullet 1\n> - Bullet 2\n>\n> 1. Number 1\n> 2. Number 2', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(listCalloutHtml, /<ul>\s*<li>Bullet 1<\/li>\s*<li>Bullet 2<\/li>\s*<\/ul>/);
assert.match(listCalloutHtml, /<ol>\s*<li>Number 1<\/li>\s*<li>Number 2<\/li>\s*<\/ol>/);

// 8.9 Nested blockquotes
const nestedBqHtml = (markdownToHtml('> [!NOTE]\n> Text before\n>\n> > A quote inside\n>\n> Text after', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(nestedBqHtml, /<blockquote>\s*<p>A quote inside<\/p>\s*<\/blockquote>/);

// 8.10 Code blocks
const codeBlockCalloutHtml = (markdownToHtml('> [!TIP] Code sample\n> ```js\n> const msg = "hi";\n> ```', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(codeBlockCalloutHtml, /<pre><code class="language-js">const msg = "hi";\s*<\/code><\/pre>/);

// 8.11 Images
const imgCalloutHtml = (markdownToHtml('> [!NOTE]\n> ![Photo](mountain.jpg)', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(imgCalloutHtml, /<img src="mountain\.jpg" alt="Photo">/);

// 8.12 Inline and display math
const mathCalloutHtml = (markdownToHtml('> [!NOTE]\n> $E=mc^2$\n>\n> $$\nx=1\n$$', {
  features: { math: true },
  mdastPlugins: [callout, math],
}) as MarkdownToHtmlResult).html;
assert.match(mathCalloutHtml, /<span class="katex">/);
assert.match(mathCalloutHtml, /<div class="math-display" data-md="\$\$">/);

// 8.13 Footnotes
const footnoteCalloutHtml = (markdownToHtml('> [!NOTE]\n> Point[^fn]\n\n[^fn]: Footnote explanation', {
  features: { gfm: { footnotes: true } },
  mdastPlugins: [callout],
}) as MarkdownToHtmlResult).html;
assert.match(footnoteCalloutHtml, /data-footnote-ref/);
assert.match(footnoteCalloutHtml, /Footnote explanation/);

// 8.14 Unknown callout types remain blockquotes
const unknownHtml = (markdownToHtml('> [!UNKNOWN]\n> This is not a callout.', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(unknownHtml.trim(), /^<blockquote>\s*<p>\[!UNKNOWN\]\s*This is not a callout\.\s*<\/p>\s*<\/blockquote>$/);

// 8.15 Malformed callout syntax remains blockquote
const malformedHtml1 = (markdownToHtml('> [!note\n> Unclosed bracket', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(malformedHtml1, /^<blockquote>/);
const malformedHtml2 = (markdownToHtml('> [! 123]\n> Invalid chars', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(malformedHtml2, /^<blockquote>/);

// 8.16 Ordinary blockquotes remain unchanged
const ordinaryBqHtml = (markdownToHtml('> Just a normal blockquote.\n> Second line.', { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(ordinaryBqHtml.trim(), /^<blockquote>\s*<p>Just a normal blockquote\.\s*Second line\.\s*<\/p>\s*<\/blockquote>$/);

// 8.17 Multiple callouts in one document
const multiCalloutDoc = `> [!NOTE] First Note\n> Content 1.\n\n> [!WARNING] Second Warning\n> Content 2.`;
const multiCalloutHtml = (markdownToHtml(multiCalloutDoc, { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(multiCalloutHtml, /<aside class="callout callout-note"/);
assert.match(multiCalloutHtml, /<aside class="callout callout-warning"/);

// 8.18 Callouts inside nested Markdown structures (e.g. list items)
const nestedInListDoc = `- Parent list item\n  > [!NOTE] Note in list\n  > Deep content`;
const nestedInListHtml = (markdownToHtml(nestedInListDoc, { mdastPlugins: [callout] }) as MarkdownToHtmlResult).html;
assert.match(nestedInListHtml, /<li>Parent list item\s*<aside class="callout callout-note"/);

// 8.19 Source gutter integration
const gutterCalloutHtml = (markdownToHtml('> [!TIP]\n> Gutter test\n\n> Normal quote', {
  mdastPlugins: [callout],
  hastPlugins: [sourceGutter],
}) as MarkdownToHtmlResult).html;
assert.match(gutterCalloutHtml, /<aside class="callout callout-tip" data-callout="tip" data-md="\[!tip\]">/);
assert.match(gutterCalloutHtml, /<blockquote data-md=">">/);

console.log('✓ native markdown callouts: ok');

console.log('── ALL TESTS PASSED! ──');
