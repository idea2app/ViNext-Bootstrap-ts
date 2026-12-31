import { IDType } from 'mobx-restful';

export default {
  welcome_to: '歡迎使用',
  get_started_by_editing: '開始你的專案吧，編輯',
  upstream_projects: '上游專案',
  home_page: '主頁',
  source_code: '源代碼',
  component: '元件',
  pagination: '分頁',
  powered_by: '強力驅動自',
  documentation: '文檔',
  documentation_summary: '查找有關 ViNext 功能和 API 的深入資訊。',
  learn: '學習',
  learn_summary: '透過文件和範例了解 ViNext。',
  examples: '示例',
  examples_summary: '探索 ViNext Bootstrap 範例專案。',
  deploy: '部署',
  deploy_summary: '將 ViNext 應用程式部署到 Cloudflare Workers。',

  // Pagination Table
  create: '新增',
  view: '查看',
  submit: '提交',
  cancel: '取消',
  edit: '編輯',
  delete: '刪除',
  total_x_rows: ({ totalCount }: { totalCount: number }) =>
    `共 ${totalCount} 行`,
  sure_to_delete_x: ({ keys }: { keys: IDType[] }) =>
    `您確定刪除 ${keys.join('、')} 嗎？`,
  repository_name: '倉庫名',
  programming_language: '編程語言',
  topic: '話題',
  star_count: '星標數',
  description: '描述',

  // Scroll List
  scroll_list: '滾動列表',
  load_more: '加載更多……',
  no_more: '沒有更多',

  // MDX Article
  article: '文章',
  language: '語言',
  navigation: '切換導覽選單',
  theme: '切換明暗主題',
  editorUploadNotice: '圖片將上傳至公開的 Escuela JS 示範服務。',
  notFound: '找不到頁面',
  backHome: '返回首頁',
  error: '發生錯誤',
  retry: '重試',
} as const;
