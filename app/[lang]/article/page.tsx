import { ArticleMeta, articleList, articles } from "@/lib/article";
import { pageMetadata } from "@/lib/metadata";
import { createI18nStore } from "@/translation";
import { defaultLocale, isLanguageCode } from "@/translation/constant";

export const generateMetadata = ({
  params,
}: {
  params: Promise<{ lang: string }>;
}) => pageMetadata(params, "article");

const renderTree = (list: ArticleMeta[], language: string) => (
  <ol>
    {list.map(({ name, path, title, meta, subs }) => (
      <li key={path || name}>
        {path ? (
          <a
            className="h4 d-flex justify-content-between align-items-center"
            href={`/${language}/article/${path}`}
          >
            {title || name}{" "}
            {(meta?.updated || meta?.date) && (
              <time className="fs-6" dateTime={meta.updated || meta.date}>
                {meta.updated || meta.date}
              </time>
            )}
          </a>
        ) : (
          <details>
            <summary className="h4">{name}</summary>
            {renderTree(subs, language)}
          </details>
        )}
      </li>
    ))}
  </ol>
);

export default async function ArticleIndexPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const language = isLanguageCode(lang) ? lang : defaultLocale;
  const { t } = createI18nStore(language);
  const { length } = articleList.filter(({ path }) => path);

  return (
    <article>
      <h1 className="my-4">
        {t("article")} ({length})
      </h1>
      {renderTree(articles, language)}
    </article>
  );
}
