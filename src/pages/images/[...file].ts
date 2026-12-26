import { readFile, realpath } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import type { APIRoute, MarkdownInstance } from 'astro';
import site from '../../config/site';
import { mediaPath, mediaRoute, mediaSource } from '../../config/media.mjs';

const types: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', avif: 'image/avif', pdf: 'application/pdf', mp4: 'video/mp4',
  zip: 'application/zip', csv: 'text/csv', txt: 'text/plain',
};

function collect(value: unknown, paths: Set<string>, rendered = false) {
  if (typeof value === 'string') {
    const reference = mediaPath(value, import.meta.env.BASE_URL.replace(/\/$/, ''));
    if (!reference) return;
    const file = rendered ? mediaSource(reference.file) : reference.file;
    if (Object.hasOwn(types, file.split('.').at(-1)?.toLowerCase() ?? '')) paths.add(file);
  } else if (Array.isArray(value)) {
    for (const item of value) collect(item, paths);
  } else if (value && typeof value === 'object' && !('visible' in value && value.visible === false)) {
    for (const item of Object.values(value)) collect(item, paths);
  }
}

export async function getStaticPaths() {
  const paths = new Set<string>();
  collect(site.homeBlocks, paths);
  collect(site.cv.pdf, paths);
  const entries = import.meta.glob<MarkdownInstance<{ published?: boolean }>>('../../../content/{pages,works,journal}/*.md', { eager: true });
  for (const entry of Object.values(entries)) {
    if (entry.frontmatter.published !== true) continue;
    collect(entry.frontmatter, paths);
    for (const [, url] of (await entry.compiledContent()).matchAll(/\s(?:src|href)="([^"]+)"/g)) {
      collect(url.replace(/&amp;/g, '&'), paths, true);
    }
  }
  return [...paths].map((file) => ({ params: { file: mediaRoute(file) }, props: { file } }));
}

export const GET: APIRoute = async ({ props }) => {
  const root = resolve('content/media');
  const file = typeof props.file === 'string' ? props.file : '';
  const target = resolve(root, file);
  if (target !== root && target.startsWith(root + sep)) {
    try {
      const actualRoot = await realpath(root);
      const actualFile = await realpath(target);
      if (!actualFile.startsWith(actualRoot + sep)) return new Response(null, { status: 404 });
      const data = await readFile(actualFile);
      const type = types[file.split('.').at(-1)?.toLowerCase() ?? ''] ?? 'application/octet-stream';
      return new Response(new Uint8Array(data), { headers: { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' } });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  return new Response(null, { status: 404 });
};
