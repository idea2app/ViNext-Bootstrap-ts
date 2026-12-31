import PaginationExample from "./Example";
import { pageMetadata } from "@/lib/metadata";
import { createI18nStore } from "@/translation";
import { defaultLocale, isLanguageCode } from "@/translation/constant";

export const generateMetadata = ({
  params,
}: {
  params: Promise<{ lang: string }>;
}) => pageMetadata(params, "pagination");

export default async function PaginationPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const language = isLanguageCode(lang) ? lang : defaultLocale;
  const { t } = createI18nStore(language);

  return (
    <>
      <h1 className="my-4">{t("pagination")}</h1>
      <PaginationExample />
    </>
  );
}
