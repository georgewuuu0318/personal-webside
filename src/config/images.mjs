export function imageClasses({ desktop, mobile, align, fit } = {}) {
  const allowed = (value, values, fallback) => values.includes(value) ? value : fallback;
  const widths = ['full', 'three-quarters', 'half', 'third'];
  return [
    'responsive-image',
    'image-desktop-' + allowed(desktop, widths, 'full'),
    'image-mobile-' + allowed(mobile, widths, 'full'),
    'image-align-' + allowed(align, ['start', 'center', 'end'], 'center'),
    'image-fit-' + allowed(fit, ['contain', 'cover'], 'contain'),
  ].join(' ');
}

export function coverClasses(data) {
  return imageClasses({ desktop: data.coverDesktopWidth, mobile: data.coverMobileWidth, align: data.coverAlign, fit: data.coverFit });
}

export function blockImageClasses(data) {
  return imageClasses({ desktop: data.imageDesktopWidth, mobile: data.imageMobileWidth, align: data.imageAlign, fit: data.imageFit });
}
