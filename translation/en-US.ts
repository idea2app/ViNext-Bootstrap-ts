import { IDType } from 'mobx-restful';

export default {
  welcome_to: 'Welcome to',
  get_started_by_editing: 'Get started by editing',
  upstream_projects: 'Upstream projects',
  home_page: 'Home Page',
  source_code: 'Source Code',
  component: 'Component',
  pagination: 'Pagination',
  powered_by: 'Powered by',
  documentation: 'Documentation',
  documentation_summary:
    'Find in-depth information about ViNext features and APIs.',
  learn: 'Learn',
  learn_summary: 'Explore the ViNext documentation and examples.',
  examples: 'Examples',
  examples_summary: 'Discover the ViNext Bootstrap example project.',
  deploy: 'Deploy',
  deploy_summary:
    'Deploy your ViNext application to Cloudflare Workers.',

  // Pagination Table
  create: 'Create',
  view: 'View',
  submit: 'Submit',
  cancel: 'Cancel',
  edit: 'Edit',
  delete: 'Delete',
  total_x_rows: ({ totalCount }: { totalCount: number }) =>
    `Total ${totalCount} rows`,
  sure_to_delete_x: ({ keys }: { keys: IDType[] }) =>
    `Are you sure to delete ${keys.join(', ')}?`,
  repository_name: 'Repository Name',
  programming_language: 'Programming Language',
  topic: 'Topic',
  star_count: 'Star Count',
  description: 'Description',

  // Scroll List
  scroll_list: 'Scroll List',
  load_more: 'Load more...',
  no_more: 'No more',

  // MDX Article
  article: 'Article',
  language: 'Language',
  navigation: 'Toggle navigation',
  theme: 'Toggle light and dark theme',
  editorUploadNotice: 'Images are uploaded to the public Escuela JS demo service.',
  notFound: 'Page not found',
  backHome: 'Back to home',
  error: 'Something went wrong',
  retry: 'Try again',
} as const;
