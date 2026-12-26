import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerTraditionalChinese } from '../src/admin/locale.ts';

test('extends the Decap Traditional Chinese locale without replacing other messages', () => {
  const original = { auth: { login: '登入' }, editor: { editorWidgets: { markdown: { bold: '粗體' }, image: {}, file: {}, list: {} } } };
  let registered;
  registerTraditionalChinese({ getLocale: () => original, registerLocale: (name, locale) => { registered = { name, locale }; } });
  assert.equal(registered.name, 'zh_Hant');
  assert.equal(registered.locale.auth.login, '登入');
  const widgets = registered.locale.editor.editorWidgets;
  assert.equal(widgets.markdown.bold, '粗體');
  assert.equal(widgets.markdown.strikethrough, '刪除線');
  assert.equal(widgets.image.chooseUrl, '從網址插入');
  assert.equal(widgets.image.replaceUrl, '以網址替換');
  assert.equal(widgets.list.addType, '新增');
});
