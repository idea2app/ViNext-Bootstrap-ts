"use client";

import Link from "next/link";
import { useI18n } from "@/components/I18nProvider";
import { Card } from "@/components/Idea-React";
import { NotFoundCard } from "@/components/NotFoundCard";

export default function NotFound() {
  const { currentLanguage, t } = useI18n();

  return (
    <>
      <Card className="text-center p-5">
        <h1>404</h1>
        <p>{t("notFound")}</p>
        <Link href={`/${currentLanguage}`}>{t("backHome")}</Link>
      </Card>
      <NotFoundCard statusCode={404} title={t("notFound")} />
    </>
  );
}
