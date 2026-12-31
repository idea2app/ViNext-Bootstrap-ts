import type { MDXContent, MDXModule } from "mdx/types";
import articleTree from "virtual:article-index";

import { traverseTree } from "./SSG";
import type { ArticleMeta as SourceArticleMeta } from "./SSG";

export interface ArticleMeta extends Omit<SourceArticleMeta, "subs"> {
  title?: string;
  component?: MDXContent;
  subs: ArticleMeta[];
}

interface ArticleModule extends MDXModule {
  frontmatter?: { title?: string };
}

const modules = import.meta.glob<ArticleModule>("../articles/**/*.{md,mdx}", {
  eager: true,
});

const renderableArticles = (nodes: SourceArticleMeta[]): ArticleMeta[] =>
  nodes.map(({ path, subs, ...article }) => {
    const relativePath = path?.replace(/^\//, "");
    const matchingModules = Object.entries(modules).filter(
      ([file]) =>
        file.replace(/^\.\.\/articles\//, "").replace(/\.mdx?$/i, "") ===
        relativePath,
    );
    if (path && matchingModules.length !== 1)
      throw new Error(
        `Expected one article module for ${path}, found ${matchingModules.length}.`,
      );
    const module = matchingModules[0]?.[1];

    return {
      ...article,
      path: relativePath,
      title: module?.frontmatter?.title || article.name,
      component: module?.default,
      subs: renderableArticles(subs),
    };
  });

export const articles = renderableArticles(articleTree);
export const articleList = articles.flatMap(root => [
  root,
  ...traverseTree(root, "subs"),
]);
