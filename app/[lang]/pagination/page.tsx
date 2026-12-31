import PaginationExample from "./Client";
import { cookies } from "next/headers";

import { AuthGuard } from "@/components/AuthGuard";
import { authService } from "@/service/auth";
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
  const session = await authService.getSession(
    (await cookies()).get(authService.sessionCookie)?.value,
  );

  return (
    <AuthGuard authenticated={!!session}>
      {session && (
        <>
          <h1 className="my-4">{t("pagination")}</h1>
          <PaginationExample />
        </>
      )}
    </AuthGuard>
  );
}
