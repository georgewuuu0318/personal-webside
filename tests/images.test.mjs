import assert from 'node:assert/strict';
import { test } from 'node:test';
import { imageClasses, coverClasses, blockImageClasses } from '../src/config/images.mjs';
import { renderBlocks } from '../src/config/blocks.ts';

test('defaults to contained full width images and accepts separate device settings', () => {
  assert.equal(imageClasses(), 'responsive-image image-desktop-full image-mobile-full image-align-center image-fit-contain');
  const expected = 'responsive-image image-desktop-half image-mobile-full image-align-end image-fit-cover';
  assert.equal(coverClasses({ coverDesktopWidth: 'half', coverMobileWidth: 'full', coverAlign: 'end', coverFit: 'cover' }), expected);
  assert.equal(blockImageClasses({ imageDesktopWidth: 'half', imageMobileWidth: 'full', imageAlign: 'end', imageFit: 'cover' }), expected);
  assert.equal(imageClasses({ desktop: 'invalid', fit: 'invalid' }), imageClasses());
});

test('renders image and gallery wrappers without changing media URLs', () => {
  const html = renderBlocks([
    { type: 'image', image: '/images/landscape.jpg', imageMobileWidth: 'half' },
    { type: 'gallery', items: [{ image: '/images/portrait.jpg', alt: '直式' }] },
  ], { asset: (path) => '/personal-webside' + path });
  assert.match(html, /image-mobile-half/);
  assert.match(html, /src="\/personal-webside\/images\/landscape.jpg"/);
  assert.match(html, /class="block-gallery"><div class="responsive-image/);
  assert.match(html, /alt="直式"/);
});
