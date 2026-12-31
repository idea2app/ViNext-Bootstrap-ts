"use client";

import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardImage,
  CardText,
  CardTitle,
  Col,
  Row,
} from "idea-react";
import { observer } from "mobx-react";
import { Component, ContextType } from "react";

import project, { Project } from "@/models/Project";
import { I18nContext } from "@/components/I18nProvider";

@observer
export class HomeProjects extends Component {
  static contextType = I18nContext;
  declare context: ContextType<typeof I18nContext>;

  componentDidMount() {
    project.getList(
      "facebook/react",
      "microsoft/TypeScript",
      "mobxjs/mobx",
      "EasyWebApp/KoAJAX",
      "idea2app/Idea-React",
      "idea2app/MobX-RESTful-table",
    );
  }

  componentWillUnmount() {
    project.clearList();
  }

  renderProject = ({
    id,
    name,
    logo,
    description,
    homepage,
    html_url,
  }: Project) => {
    const { t } = this.context!;

    return (
      <Col key={id} className="mb-3">
        <Card className="h-100">
          <CardImage placement="top" src={logo} alt={name} />
          <CardBody>
            <CardTitle>{name}</CardTitle>
            <CardText>{description}</CardText>
          </CardBody>
          <CardFooter className="d-flex justify-content-between">
            <Button
              variant="solid"
              theme="primary"
              size="sm"
              target="_blank"
              href={homepage ?? undefined}
            >
              {t("home_page")}
            </Button>
            <Button
              variant="solid"
              theme="success"
              size="sm"
              target="_blank"
              href={html_url}
            >
              {t("source_code")}
            </Button>
          </CardFooter>
        </Card>
      </Col>
    );
  };

  render() {
    const { list } = project;

    return (
      <Row xs={1} sm={2} lg={4}>
        {list.map(this.renderProject)}
      </Row>
    );
  }
}
