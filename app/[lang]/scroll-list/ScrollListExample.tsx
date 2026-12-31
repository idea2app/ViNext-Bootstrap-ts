"use client";

import { Col, Container, Loading, Row } from "idea-react";
import { GitRepository } from "mobx-github";
import { observer } from "mobx-react";
import { ScrollList } from "mobx-restful-table";
import { FC } from "react";

import { repositoryStore } from "@/models/Base";
import { GitCard } from "@/components/GitCard";
import { useI18n } from "@/components/I18nProvider";

const ScrollListPage: FC<{
  initialData: GitRepository[];
}> = observer(({ initialData }) => {
  const i18n = useI18n();

  return (
    <Container>
      <h1 className="my-4">{i18n.t("scroll_list")}</h1>

      {repositoryStore.downloading > 0 && <Loading />}

      <ScrollList
        translator={i18n}
        store={repositoryStore}
        defaultData={initialData}
        renderList={(allItems) => (
          <Row as="ul" className="list-unstyled g-4" xs={1} sm={2}>
            {allItems.map((item) => (
              <Col key={item.id} as="li">
                <GitCard className="h-100 shadow-sm" {...item} />
              </Col>
            ))}
          </Row>
        )}
      />
    </Container>
  );
});
export default ScrollListPage;
