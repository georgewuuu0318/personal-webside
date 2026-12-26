export function registerTraditionalChinese(cms: any) {
  const locale = cms.getLocale('zh_Hant');
  const widgets = locale.editor.editorWidgets;
  cms.registerLocale('zh_Hant', {
    ...locale,
    editor: {
      ...locale.editor,
      editorWidgets: {
        ...widgets,
        list: { ...widgets.list, add: '新增%{item}', addType: '新增' },
        image: { ...widgets.image, choose: '選擇圖片', chooseMultiple: '選擇圖片', chooseUrl: '從網址插入', replaceUrl: '以網址替換', promptUrl: '輸入圖片網址', chooseDifferent: '選擇其他圖片', addMore: '新增圖片', remove: '移除圖片', removeAll: '移除所有圖片' },
        file: { ...widgets.file, chooseUrl: '從網址插入', replaceUrl: '以網址替換', promptUrl: '輸入檔案網址', chooseMultiple: '選擇檔案', addMore: '新增檔案', removeAll: '移除所有檔案' },
        markdown: { ...widgets.markdown, strikethrough: '刪除線', linkPrompt: '輸入連結網址', richText: '格式化文字', toggleMode: { rich: '切換至格式化文字', markdown: '切換至 Markdown' } },
      },
    },
  });
}
