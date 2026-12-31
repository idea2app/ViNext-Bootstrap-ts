import { IDType } from 'mobx-restful';

export default {
  welcome_to: '欢迎使用',
  get_started_by_editing: '开始你的项目吧，编辑',
  upstream_projects: '上游项目',
  home_page: '主页',
  source_code: '源代码',
  component: '组件',
  pagination: '分页',
  auth_username: '用户名',
  auth_password: '密码',
  auth_login: '登录',
  auth_register: '注册',
  auth_invalid: '用户名或密码错误。',
  auth_invalid_input: '用户名须为 3–30 位字母、数字或下划线，密码须为 8–128 位。',
  auth_user_exists: '该用户名已被注册。',
  auth_rate_limit: '尝试次数过多，请稍后再试。',
  auth_error: '认证失败，请重试。',
  powered_by: '强力驱动自',
  documentation: '文档',
  documentation_summary: '查找有关 ViNext 功能和 API 的深入信息。',
  learn: '学习',
  learn_summary: '通过文档和示例了解 ViNext。',
  examples: '示例',
  examples_summary: '探索 ViNext Bootstrap 示例项目。',
  deploy: '部署',
  deploy_summary: '将 ViNext 应用部署到 Cloudflare Workers。',

  // Pagination Table
  create: '新增',
  view: '查看',
  submit: '提交',
  cancel: '取消',
  edit: '编辑',
  delete: '删除',
  total_x_rows: ({ totalCount }: { totalCount: number }) =>
    `共 ${totalCount} 行`,
  sure_to_delete_x: ({ keys }: { keys: IDType[] }) =>
    `您确定删除 ${keys.join('、')} 吗？`,
  repository_name: '仓库名',
  programming_language: '编程语言',
  topic: '话题',
  star_count: '星标数',
  description: '描述',

  // Scroll List
  scroll_list: '滚动列表',
  load_more: '加载更多……',
  no_more: '没有更多',

  // MDX Article
  article: '文章',
  language: '语言',
  navigation: '切换导航菜单',
  theme: '切换明暗主题',
  editorUploadNotice: '图片将上传至公开的 Escuela JS 演示服务。',
  notFound: '页面不存在',
  backHome: '返回首页',
  error: '出现错误',
  retry: '重试',
} as const;
