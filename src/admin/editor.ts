import { resolveEditorMedia, resolveWidgetMedia } from '../config/media.mjs';
import { previewMarkdownImages } from '../config/markdown-preview.mjs';
import { registerTraditionalChinese } from './locale';
import { categoryConflicts, categoryError } from '../config/categories.mjs';
import styles from '../styles/blocks.css?raw';
import imageStyles from '../styles/images.css?raw';
import { coverClasses } from '../config/images.mjs';
import { renderBlocks } from '../config/blocks';

const globals = window as any;
const { CMS, h, PORTFOLIO_CONFIG: config } = globals;

registerTraditionalChinese(CMS);
const imageWidget = CMS.getWidget('image');
function DraftImageControl(props: any) {
  const mediaFiles = props.entry?.get('mediaFiles')?.toJS() ?? [];
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const getAsset = (value: string, field: unknown) => resolveWidgetMedia(value, field, props.getAsset, mediaFiles, base);
  return h(imageWidget.control, { ...props, getAsset });
}
CMS.registerWidget('image', DraftImageControl, imageWidget.preview, imageWidget.schema);

function preview({ entry, getAsset, widgetFor }: any) {
  const data = entry.get('data').toJS();
  const mediaFiles: { path: string; url?: string; displayURL?: string }[] = entry.get('mediaFiles')?.toJS() ?? [];
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const resolveAsset = (path: string) => resolveEditorMedia(path, { base, mediaFiles, getAsset });
  const html = renderBlocks(data.blocks ?? data.homeBlocks, {
    asset: resolveAsset,
  });
  const bodyWidget = data.body ? widgetFor('body') : null;
  const bodyPreview = bodyWidget ? h(bodyWidget.type, {
    ...bodyWidget.props,
    value: previewMarkdownImages(data.body, resolveAsset),
  }) : null;
  const homeTiles = Array.isArray(data.home) ? data.home.filter(({ visible }: any) => visible !== false) : [];
  return h('div', { className: 'editor-preview' },
    h('fieldset', { className: 'preview-device' },
      h('legend', null, '預覽尺寸'),
      h('label', null, h('input', { type: 'radio', name: 'width', value: 'desktop', defaultChecked: true }), ' 桌面'),
      h('label', null, h('input', { type: 'radio', name: 'width', value: 'mobile' }), ' 手機'),
    ),
    h('article', { className: 'preview-page' },
      h('h1', null, data.title ?? data.name),
      data.description ? h('p', null, data.description) : null,
      data.cover ? h('div', { className: 'cover-region' }, h('div', { className: coverClasses(data) },
        h('img', { src: resolveAsset(data.cover), alt: data.coverAlt ?? '', loading: 'lazy' }))) : null,
      homeTiles.length ? h('div', { className: 'preview-tiles' }, homeTiles.map(({ title, label }: any, index: number) =>
        h('section', { key: index }, h('small', null, label), h('h2', null, title)))) : null,
      h('div', { className: 'block-grid' },
        h('div', { className: 'block-grid-inner', dangerouslySetInnerHTML: { __html: html } })),
      bodyPreview,
    ),
  );
}

function appearance({ entry }: any) {
  const data = entry.get('data').toJS();
  const sample = (mode: string) => {
    const colors = data[mode] ?? {};
    const fontFamilies = { system: 'system-ui', serif: 'Georgia, serif', mono: 'monospace' };
    return h('section', {
      key: mode,
      className: 'appearance-sample',
      style: { background: colors.background, color: colors.text, fontFamily: fontFamilies[data.font as keyof typeof fontFamilies] },
    },
    h('p', { style: { color: colors.muted } }, mode === 'light' ? '淺色' : '深色'),
    h('div', { style: { background: colors.surface } }, h('h2', null, '文字與卡片'), h('p', { style: { color: colors.brand } }, '品牌色範例')));
  };
  return h('div', { className: 'editor-preview' }, ['light', 'dark'].map(sample));
}

CMS.registerPreviewStyle(styles + imageStyles + `
  body { margin:0; font: 16px/1.6 system-ui,sans-serif; color:#1d1d1f; background:#f5f5f7; }
  .editor-preview { box-sizing:border-box; padding:16px; min-width:0; max-width:100%; }
  .preview-device { border:1px solid #dcdfe5; margin-bottom:16px; border-radius:12px; }
  .preview-device label { display:inline-block; margin-right:12px; }
  .preview-page { box-sizing:border-box; width:100%; max-width:100%; min-width:0; margin:auto; overflow-wrap:anywhere; }
  .preview-page > h1 { margin-block:.4em; }
  .preview-device:has([value=desktop]:checked) + .preview-page .responsive-image { width:var(--image-desktop-width); --image-height:400px; }
  .preview-device:has([value=mobile]:checked) + .preview-page .responsive-image { width:var(--image-mobile-width); --image-height:240px; }
  .preview-device:has([value=mobile]:checked) + .preview-page { max-width:390px; }
  .preview-tiles { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr)); gap:8px; margin-bottom:16px; }
  .preview-tiles section,.appearance-sample,.appearance-sample div { margin:0 0 10px; padding:12px; border-radius:12px; }
  .preview-tiles section { background:#e2ebf3; }
  .appearance-sample { border:1px solid #dcdfe5; }
`, { raw: true });

for (const collection of ['pages', 'works', 'journal', 'site']) CMS.registerPreviewTemplate(collection, preview);
CMS.registerPreviewTemplate('appearance', appearance);

CMS.registerEventListener({
  name: 'preSave',
  handler: ({ entry }: any) => {
    if (entry.get('path') !== 'src/config/site.json') return;
    const categories = entry.getIn(['data', 'categories'])?.toJS?.() ?? [];
    const conflicts = categoryConflicts(categories, globals.PORTFOLIO_CATEGORY_REFERENCES ?? []);
    if (conflicts.length) throw new Error(categoryError(conflicts));
  },
});

CMS.init({ config: { ...config, load_config_file: false } });
