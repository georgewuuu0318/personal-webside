// Resolve inline Markdown images for the CMS preview without changing code examples.
const punctuation = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/;

function escaped(text, index) {
  return text[index] === '\\' && punctuation.test(text[index + 1] ?? '');
}

function imageAt(text, start) {
  let i = start + 2;
  let brackets = 1;
  for (; i < text.length && text[i] !== '\n'; i++) {
    if (escaped(text, i)) { i++; continue; }
    if (text[i] === '[') brackets++;
    if (text[i] === ']' && --brackets === 0) break;
  }
  if (brackets || text[i + 1] !== '(') return null;
  const destinationStart = i + 2;
  i = destinationStart;
  let path;
  if (text[i] === '<') {
    const begin = ++i;
    while (i < text.length && text[i] !== '\n' && text[i] !== '>') {
      if (escaped(text, i)) i++;
      i++;
    }
    if (text[i] !== '>') return null;
    path = text.slice(begin, i++);
  } else {
    let depth = 0;
    while (i < text.length && !/\s/.test(text[i])) {
      if (escaped(text, i)) { i += 2; continue; }
      if (text[i] === '(') depth++;
      if (text[i] === ')') {
        if (!depth) break;
        depth--;
      }
      i++;
    }
    if (depth) return null;
    path = text.slice(destinationStart, i);
  }
  const destinationEnd = i;
  const suffix = text.slice(i).match(/^(?:[ \t]+(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\((?:\\.|[^)\\\n])*\)))?[ \t]*\)/);
  if (!suffix) return null;
  return { destinationStart, destinationEnd, end: i + suffix[0].length,
    path: path.replace(/\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g, '$1') };
}

export function previewMarkdownImages(markdown, resolveAsset) {
  if (typeof markdown !== 'string') return markdown;
  let result = '';
  let i = 0;
  let fence = null;
  while (i < markdown.length) {
    if (i === 0 || markdown[i - 1] === '\n') {
      const lineEnd = markdown.indexOf('\n', i);
      const end = lineEnd < 0 ? markdown.length : lineEnd + 1;
      const line = markdown.slice(i, end);
      const marker = line.match(/^ {0,3}(`{3,}|~{3,})([^\n]*)/);
      if (fence || marker || /^(?: {4}|\t)/.test(line)) {
        if (fence) {
          if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = null;
        } else if (marker) fence = marker[1];
        result += line;
        i = end;
        continue;
      }
    }
    if (escaped(markdown, i)) {
      result += markdown.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (markdown[i] === '`') {
      const run = markdown.slice(i).match(/^`+/)[0];
      const rest = markdown.slice(i + run.length);
      const closing = /`+/g;
      let match;
      while ((match = closing.exec(rest))) {
        if (match[0] === run) break;
      }
      if (match) {
        const end = i + run.length + match.index + run.length;
        result += markdown.slice(i, end);
        i = end;
        continue;
      }
      result += run;
      i += run.length;
      continue;
    }
    if (markdown.startsWith('![', i)) {
      const image = imageAt(markdown, i);
      if (image) {
        const resolved = /^\/(?!\/)/.test(image.path) && resolveAsset(image.path);
        result += resolved
          ? markdown.slice(i, image.destinationStart) + String(resolved).replace(/\(/g, '%28').replace(/\)/g, '%29') + markdown.slice(image.destinationEnd, image.end)
          : markdown.slice(i, image.end);
        i = image.end;
        continue;
      }
    }
    result += markdown[i++];
  }
  return result;
}
