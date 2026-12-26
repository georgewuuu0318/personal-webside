import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mediaPath, mediaRoute, mediaSource, portfolioMarkdown, resolveEditorMedia, resolveWidgetMedia, withMediaBase } from '../src/config/media.mjs';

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

test('resolves uploaded, reopened, replaced, and legacy cover images in CMS previews', () => {
  const base = '/personal-webside';
  const value = '/personal-webside/images/img_1531.jpeg';
  const uploaded = [{ path: 'content/media/img_1531.jpeg', displayURL: 'blob:uploaded-cover' }];
  assert.equal(resolveEditorMedia(value, { base, mediaFiles: uploaded }), 'blob:uploaded-cover');

  // A reopened entry can expose the saved asset URL instead of the upload blob.
  const reopened = [{ path: 'content/media/img_1531.jpeg', url: 'blob:reopened-cover' }];
  assert.equal(resolveEditorMedia(value, { base, mediaFiles: reopened }), 'blob:reopened-cover');

  // Replacing the cover keeps the editor bound to the new media file.
  const replacement = [{ path: 'content/media/new-cover.jpeg', displayURL: 'blob:replacement-cover' }];
  assert.equal(resolveEditorMedia('/images/new-cover.jpeg', { base, mediaFiles: replacement }), 'blob:replacement-cover');

  // Previously saved `/images/...` paths remain readable on Pages subpaths.
  assert.equal(resolveEditorMedia('/images/img_1531.jpeg', { base }), `${base}/images/img_1531.jpeg`);
  assert.equal(resolveEditorMedia(value, { base, getAsset: () => value }), value);
  assert.equal(withMediaBase(withMediaBase('/images/img_1531.jpeg', base), base), value);
  assert.equal(resolveEditorMedia(value, { base, getAsset: () => '/images/img_1531.jpeg' }), value);
  assert.equal(resolveEditorMedia('/images/img_1531.jpeg'), '/images/img_1531.jpeg');
});

test('resolves image controls from draft media and repository paths', () => {
  const base = '/personal-webside';
  const field = { name: 'cover' };
  const calls = [];
  const getAsset = (path, target) => { calls.push([path, target]); return 'blob:repository'; };
  const files = [{ path: 'content/media/test cover.png', url: 'blob:draft' }];
  assert.equal(resolveWidgetMedia('/images/test%20cover.png', field, getAsset, files, base), 'blob:draft');
  assert.equal(resolveWidgetMedia(base + '/images/replacement.png', field, getAsset, files, base), 'blob:repository');
  assert.deepEqual(calls, [['replacement.png', field]]);
  assert.equal(resolveWidgetMedia('https://example.com/photo.png', field, getAsset, files, base), 'blob:repository');
  assert.deepEqual(calls[1], ['https://example.com/photo.png', field]);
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
