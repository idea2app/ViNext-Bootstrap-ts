"use client";

import { HTTPError } from "koajax";
import { action, observable } from "mobx";
import { observer } from "mobx-react";
import { Component } from "react";

import { Alert, Container } from "./Idea-React";

@observer
export class AsyncErrorNotice extends Component {
  @observable accessor message = "";

  componentDidMount() {
    window.addEventListener("unhandledrejection", this.handleError);
  }

  componentWillUnmount() {
    window.removeEventListener("unhandledrejection", this.handleError);
  }

  @action
  handleError = ({ reason }: PromiseRejectionEvent) => {
    if (!(reason instanceof HTTPError)) return;

    const { response } = reason;
    const { body } = response;
    const message =
      body &&
      typeof body === "object" &&
      "message" in body &&
      typeof body.message === "string"
        ? body.message
        : undefined;
    this.message =
      message ||
      response?.statusText ||
      (reason instanceof Error ? reason.message : reason + "");
  };

  render() {
    return (
      this.message && (
        <Container className="pt-3">
          <Alert theme="danger" role="alert">
            {this.message}
          </Alert>
        </Container>
      )
    );
  }
}
