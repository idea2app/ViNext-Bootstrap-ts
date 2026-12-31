import mdx from "@mdx-js/rollup";
import remarkFrontmatter from "remark-frontmatter";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import rehypeMdxImportMedia from "rehype-mdx-import-media";
import type { Plugin } from "vite";

export const mdxPlugin: Plugin = {
  ...mdx({
    include: /\.mdx?$/,
    remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter],
    rehypePlugins: [rehypeMdxImportMedia],
  }),
  enforce: "pre",
};
