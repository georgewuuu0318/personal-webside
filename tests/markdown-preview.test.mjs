import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewMarkdownImages } from '../src/config/markdown-preview.mjs';
import { resolveEditorMedia } from '../src/config/media.mjs';

test('CMS Markdown resolves local image destinations including angle brackets and drafts', () => {
  const resolve = (path) => resolveEditorMedia(path, {
    base: '/personal-webside',
    mediaFiles: [{ path: 'content/media/測試 圖#?%.png', url: 'blob:draft-image' }],
  });
  const input = '![a](</images/測試%20圖%23%3F%25.png> "title") ![b](/images/shared.png)';
  assert.equal(previewMarkdownImages(input, resolve),
    '![a](blob:draft-image "title") ![b](/personal-webside/images/shared.png)');
  assert.equal(previewMarkdownImages('![remote](https://example.com/a.png)', resolve),
    '![remote](https://example.com/a.png)');
  assert.equal(previewMarkdownImages(null, resolve), null);
});
