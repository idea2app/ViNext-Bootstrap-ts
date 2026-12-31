"use client";

import { Card, CardText, CardTitle, Col, Row, Stack } from "idea-react";
import { observer } from "mobx-react";

import { HomeProjects } from "./HomeProjects";
import { useI18n } from "@/components/I18nProvider";
import { mainNav } from "@/models/Home";

const HomePage = observer(() => {
  const i18n = useI18n();
  const { t } = i18n;

  return (
    <Stack gap={10} className="my-10">
      <h1 className="m-0 text-center">
        {t("welcome_to")}
        <a
          className="text-primary mx-2"
          href="https://github.com/cloudflare/vinext"
        >
          ViNext!
        </a>
      </h1>

      <p className="text-center fs-4">
        {t("get_started_by_editing")}
        <code className="mx-2 rounded-3 bg-light">app/[lang]/page.tsx</code>
      </p>

      <Row className="g-4" xs={1} sm={2} md={4}>
        {mainNav(i18n).map(({ link, title, summary }) => (
          <Col key={link}>
            <Card className="h-100 p-4 rounded-3 border" tabIndex={-1} body>
              <CardTitle as="h2" className="fs-4 mb-3">
                <a href={link} className="stretched-link">
                  {title} &rarr;
                </a>
              </CardTitle>
              <CardText className="fs-5">{summary}</CardText>
            </Card>
          </Col>
        ))}
      </Row>

      <h2 className="m-0 text-center">{t("upstream_projects")}</h2>

      <HomeProjects />
    </Stack>
  );
});
export default HomePage;
