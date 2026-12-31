declare module 'virtual:article-index' {
  import type { ArticleMeta } from './SSG';

  const articles: ArticleMeta[];
  
  export default articles;
}
