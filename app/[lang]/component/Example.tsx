"use client";

import { Card, Container, MarkdownView } from "idea-react";
import { textJoin } from "mobx-i18n";
import { observer } from "mobx-react";
import dynamic from "next/dynamic";
import { FC, PropsWithChildren } from "react";

import { useI18n } from "@/components/I18nProvider";

const HTMLEditor = dynamic(() => import("@/components/HTMLEditor"), {
  ssr: false,
});
const CodeBlock = dynamic(
  () => import("idea-react").then((module) => module.CodeBlock),
  { ssr: false },
);
HTMLEditor.displayName = "HTMLEditor";

const Example: FC<PropsWithChildren<{ title: string }>> = ({
  title,
  children,
}) => (
  <>
    <h2 className="mt-3">{title}</h2>
    {children}
    <Card body className="my-3 bg-light">
      <CodeBlock language="tsx">{children}</CodeBlock>
    </Card>
  </>
);

const ComponentPage = observer(() => {
  const { t } = useI18n();

  const title = textJoin(t("component"), t("examples"));

  return (
    <>
      <Container>
        <h1 className="my-4 text-center">{title}</h1>

        <p className="small text-body-secondary">{t("editorUploadNotice")}</p>

        <Example title="HTML Editor">
          <HTMLEditor defaultValue="Hello, HTML!" onChange={console.info} />
        </Example>

        <Example title="Markdown to HTML">
          <MarkdownView>
            {`## Markdown demo

Rendered with **Idea React**.`}
          </MarkdownView>
        </Example>
      </Container>
    </>
  );
});
export default ComponentPage;
