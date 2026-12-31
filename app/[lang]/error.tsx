"use client";

import { useI18n } from "@/components/I18nProvider";
import { Alert, Button } from "@/components/Idea-React";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const { t } = useI18n();

  return (
    <Alert theme="danger" role="alert">
      <h1>{t("error")}</h1>
      <p>{error.message}</p>
      <Button variant="outline" theme="danger" onClick={reset}>
        {t("retry")}
      </Button>
    </Alert>
  );
}
