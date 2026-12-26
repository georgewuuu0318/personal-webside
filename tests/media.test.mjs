import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mediaPath, mediaRoute, mediaSource, portfolioMarkdown, withMediaBase } from '../src/config/media.mjs';

test('normalizes local filenames and keeps decoded disk paths distinct from browser URLs', () => {
  const path = '/images/測試 圖%23%3F%25.gif';
  assert.deepEqual(mediaPath(path), {
    file: '測試 圖#?%.gif',
    url: '/images/%E6%B8%AC%E8%A9%A6%20%E5%9C%96%23%3F%25.gif',
  });
  const base = '/renamed';
  const route = mediaRoute(mediaPath(path).file);
  assert.match(route, /^~[a-f0-9]+\.gif$/);
  assert.equal(mediaSource(route), mediaPath(path).file);
  assert.equal(withMediaBase(path, base), base + '/images/' + route);
  assert.equal(withMediaBase(base + '/images/a%20b.png', base), base + '/images/a%20b.png');
});

test('preserves URL suffixes and rejects malformed or unsafe media paths', () => {
  assert.equal(withMediaBase('/images/report.pdf#page=2', '/site'), '/site/images/report.pdf#page=2');
  assert.equal(withMediaBase('https://example.com/images/a.png', '/site'), 'https://example.com/images/a.png');
  for (const file of ['%2e%2e/a.png', 'a%2fb.png', '%00.png', 'a%ZZ.png', 'a%5cb.png']) {
    assert.equal(withMediaBase('/images/' + file, '/site'), '');
  }
});

test('rewrites Markdown-rendered image and download attributes', () => {
  const image = { properties: { src: '/images/a%20b.png' } };
  const download = { properties: { href: '/images/report.pdf' } };
  portfolioMarkdown({ base: '/site' })({ children: [image, { children: [download] }] });
  assert.equal(image.properties.src, '/site/images/a%20b.png');
  assert.equal(download.properties.href, '/site/images/report.pdf');
});

test('keeps supported video providers, localized upload paths, and download semantics', async () => {
  const { renderBlocks } = await import('../src/config/blocks.ts');
  const html = renderBlocks([
    { type: 'video', url: 'https://youtu.be/abcdefghijk' },
    { type: 'video', url: 'https://vimeo.com/123456' },
    { type: 'video', file: '/images/合成 影片.mp4' },
    { type: 'pdf', file: '/images/report.pdf' },
    { type: 'attachment', file: '/images/report.csv' },
    { type: 'image', image: '/images/hidden.png', visible: false },
  ], { asset: (path) => withMediaBase(path, '/site') });
  assert.match(html, /youtube-nocookie\.com\/embed\/abcdefghijk/);
  assert.match(html, /player\.vimeo\.com\/video\/123456/);
  assert.match(html, /<video src="\/site\/images\/[^"]+%20[^"]+\.mp4"/);
  assert.match(html, /href="\/site\/images\/report\.pdf">/);
  assert.match(html, /href="\/site\/images\/report\.csv" download/);
  assert.doesNotMatch(html, /hidden\.png/);
});
