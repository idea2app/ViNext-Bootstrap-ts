import { notFound } from "next/navigation";

import { articleList } from "@/lib/article";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const article = articleList.find(({ path }) => path === slug.join("/"));
  return {
    title: `${article?.title || slug.at(-1)} - ViNext Bootstrap TypeScript`,
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const article = articleList.find(({ path }) => path === slug.join("/"));
  if (!article?.component) notFound();

  return (
    <article>
      <h1 className="my-4">{article.title}</h1>
      <article.component />
    </article>
  );
}
