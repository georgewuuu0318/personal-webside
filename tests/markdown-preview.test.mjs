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

test('leaves inline, fenced and indented code and escaped images untouched', () => {
  const code = [
    '`![x](/images/a.png)`',
    '`` example ` ![x](/images/a.png) ``',
    '```md\n![x](/images/a.png)\n```',
    '~~~~\n![x](/images/a.png)\n~~~~',
    '    ![x](/images/a.png)',
    '\\![x](/images/a.png)',
  ].join('\n');
  assert.equal(previewMarkdownImages(code, () => { throw Error('code was resolved'); }), code);
  assert.equal(previewMarkdownImages(code + '\n![real](/images/b.png)', () => 'blob:b'),
    code + '\n![real](blob:b)');
});

test('resolves balanced and escaped parentheses while retaining titles and external URLs', () => {
  const calls = [];
  const resolve = (path) => { calls.push(path); return 'blob:resolved'; };
  const input = '![a](/images/a(b(c)).png "title (one)") ![b](/images/a\\)b.png \'caption\') ' +
    '![c](</images/a (b).png> (caption)) ![remote](https://example.com/a(b).png "remote")';
  assert.equal(previewMarkdownImages(input, resolve),
    '![a](blob:resolved "title (one)") ![b](blob:resolved \'caption\') ' +
    '![c](blob:resolved (caption)) ![remote](https://example.com/a(b).png "remote")');
  assert.deepEqual(calls, ['/images/a(b(c)).png', '/images/a)b.png', '/images/a (b).png']);
});
