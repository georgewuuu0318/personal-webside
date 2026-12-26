// Normalize local Markdown image destinations only for the CMS preview.
export function previewMarkdownImages(markdown, resolveAsset) {
  if (typeof markdown !== 'string') return markdown;
  return markdown.replace(/(!\[[^\]\n]*\]\()(<[^>\n]+>|[^\s)\n]+)([^)\n]*\))/g,
    (match, start, destination, end) => {
      const path = destination.startsWith('<') ? destination.slice(1, -1) : destination;
      if (!/^\/(?!\/)/.test(path)) return match;
      const resolved = resolveAsset(path);
      return resolved ? start + resolved + end : match;
    });
}
