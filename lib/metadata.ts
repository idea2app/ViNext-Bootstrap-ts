import { textJoin } from "mobx-i18n";

import { createI18nStore } from "../translation";
import { defaultLocale, isLanguageCode } from "../translation/constant";

type PageTitleKey =
  | "home_page"
  | "article"
  | "component"
  | "examples"
  | "pagination"
  | "scroll_list";

export async function pageMetadata(
  params: Promise<{ lang: string }>,
  ...keys: PageTitleKey[]
) {
  const { lang } = await params;
  const { t } = createI18nStore(isLanguageCode(lang) ? lang : defaultLocale);

  return {
    title: `${textJoin(...keys.map((key) => t(key)))} - ViNext Bootstrap TypeScript`,
  };
}
