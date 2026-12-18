/**
 * A site's own stylesheet: site/custom.css in the content directory
 * (next to site/config.md). Read at build time and inlined after Tiny's
 * styles; Tiny's CSS sits in the `tiny` cascade layer, so these unlayered
 * rules win without !important. Missing file: nothing is added.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONTENT_ROOT } from './paths.ts';

export const CUSTOM_CSS_FILE = 'site/custom.css';

export function loadCustomCss(contentRoot: string = CONTENT_ROOT): string {
  let css: string;
  try {
    css = readFileSync(join(contentRoot, CUSTOM_CSS_FILE), 'utf8');
  } catch {
    return '';
  }

  // Inlined inside <style>: a stray "</style" in a comment or string would
  // end the element early, so break it up.
  return css.trim().replace(/<\/style/gi, '<\\/style');
}
