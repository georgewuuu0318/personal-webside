const mediaPrefix = '/images/';

export function mediaPath(value, base = '') {
  if (typeof value !== 'string') return null;
  const prefix = base && value.startsWith(base + mediaPrefix) ? base + mediaPrefix : mediaPrefix;
  if (!value.startsWith(prefix)) return null;
  const [, address, suffix] = value.slice(prefix.length).match(/^([^?#]*)(.*)$/s);
  try {
    const parts = address.split('/').map(decodeURIComponent);
    if (parts.some((part) => !part || part === '.' || part === '..' || /[\/\\\u0000-\u001f\u007f]/.test(part))) return null;
    return { file: parts.join('/'), url: mediaPrefix + parts.map(encodeURIComponent).join('/') + suffix };
  } catch {
    return null;
  }
}

// Astro reserves delimiters in generated route names. Use a reversible URL-safe
// filename for those cases while retaining the original file in the repository.
export function mediaRoute(file) {
  const parts = file.split('/');
  if (!parts.some((part) => /[#?%]/.test(part) || part.startsWith('~'))) return file;
  const bytes = new TextEncoder().encode(file);
  return '~' + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('') + '.' + file.split('.').at(-1);
}

export function mediaSource(route) {
  const encoded = route.match(/^~((?:[a-f0-9]{2})+)\.[a-z0-9]+$/i)?.[1];
  if (!encoded) return route;
  return new TextDecoder().decode(Uint8Array.from(encoded.match(/../g), (byte) => parseInt(byte, 16)));
}

export function withMediaBase(value, base = '') {
  const path = mediaPath(value, base);
  if (path) {
    const route = mediaRoute(path.file);
    return base + (route === path.file ? path.url : mediaPrefix + route + path.url.replace(/^[^?#]*/, ''));
  }
  return value.startsWith(mediaPrefix) || (base && value.startsWith(base + mediaPrefix)) ? '' : value;
}

export function resolveEditorMedia(value, { base = '', mediaFiles = [], getAsset = () => null } = {}) {
  const reference = mediaPath(value, base);
  if (!reference) return value;
  const file = mediaFiles.find((item) => item.path === 'content/media/' + reference.file);
  const candidate = file?.url || file?.displayURL || getAsset(reference.url) || getAsset(value);
  const resolved = candidate == null ? '' : String(candidate);
  if (resolved && resolved !== value && resolved !== reference.url) return resolved;
  return withMediaBase(value, base);
}

// Decap treats leading slashes as public URLs. Resolve local image fields by
// repository filename so unpublished assets can be loaded from the draft.
export function resolveWidgetMedia(value, field, getAsset, mediaFiles = [], base = '') {
  const reference = mediaPath(value, base);
  if (!reference) return getAsset(value, field);
  const file = mediaFiles.find((item) => item.path === 'content/media/' + reference.file);
  return file?.url || file?.displayURL || getAsset(reference.file, field);
}

export function portfolioMarkdown({ base }) {
  return (tree) => {
    function visit(node) {
      for (const key of ['src', 'href']) {
        const value = node.properties?.[key];
        if (typeof value === 'string') node.properties[key] = withMediaBase(value, base);
      }
      node.children?.forEach(visit);
    }
    visit(tree);
  };
}
