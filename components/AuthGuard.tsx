"use client";

import {
  Alert,
  Button,
  Container,
  Form,
  FormControl,
  FormFloatingLabel,
  FormLabel,
  Spinner,
  Stack,
} from "idea-react";
import { action, observable } from "mobx";
import { observer } from "mobx-react";
import {
  ChangeEvent,
  Component,
  ContextType,
  PropsWithChildren,
  SubmitEvent,
} from "react";

import { AuthError, AuthModel } from "@/models/Auth";
import { I18nContext } from "./I18nProvider";

export type AuthGuardProps = PropsWithChildren<{ authenticated: boolean }>;

@observer
export class AuthGuard extends Component<AuthGuardProps> {
  static displayName = "AuthGuard";
  static contextType = I18nContext;
  declare context: ContextType<typeof I18nContext>;

  store = new AuthModel();

  @observable accessor username = "";
  @observable accessor password = "";
  @observable accessor registering = false;
  @observable accessor pending = false;
  @observable accessor error: AuthError | undefined;

  @action
  setUsername = (event: ChangeEvent<HTMLInputElement>) => {
    this.username = event.target.value;
  };

  @action
  setPassword = (event: ChangeEvent<HTMLInputElement>) => {
    this.password = event.target.value;
  };

  @action
  toggleMode = () => {
    this.registering = !this.registering;
    this.error = undefined;
  };

  @action
  setResult(pending: boolean, error?: AuthError) {
    this.pending = pending;
    this.error = error;
  }

  submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (this.pending) return;
    this.setResult(true);
    try {
      const error = await this.store.authenticate(
        this.username,
        this.password,
        this.registering,
      );
      if (error) this.setResult(false, error);
      else window.location.reload();
    } catch (error) {
      console.error("Authentication failed:", error);
      this.setResult(false, "auth_error");
    }
  };

  renderLogin() {
    if (!this.context) throw new Error("I18nProvider is missing.");
    const { t } = this.context;
    const { username, password, registering, pending, error } = this;

    return (
      <Stack gap={7}>
        <h1 className="text-center mb-0">
          {t(registering ? "auth_register" : "auth_login")}
        </h1>
        {error && <Alert theme="danger">{t(error)}</Alert>}
        <Form onSubmit={this.submit}>
          <Stack gap={7}>
            <FormFloatingLabel>
              <FormLabel htmlFor="auth-username" plain>
                {t("auth_username")}
              </FormLabel>
              <FormControl
                id="auth-username"
                placeholder={t("auth_username")}
                autoComplete="username"
                required
                minLength={3}
                maxLength={30}
                pattern="[a-zA-Z0-9_]{3,30}"
                value={username}
                disabled={pending}
                onChange={this.setUsername}
              />
            </FormFloatingLabel>
            <FormFloatingLabel>
              <FormLabel htmlFor="auth-password" plain>
                {t("auth_password")}
              </FormLabel>
              <FormControl
                id="auth-password"
                placeholder={t("auth_password")}
                type="password"
                autoComplete={registering ? "new-password" : "current-password"}
                required
                minLength={8}
                maxLength={128}
                value={password}
                disabled={pending}
                onChange={this.setPassword}
              />
            </FormFloatingLabel>
            <Stack
              direction="horizontal"
              gap={4}
              className="justify-content-center flex-wrap"
            >
              <Button type="submit" variant="solid" disabled={pending}>
                {pending && <Spinner size="sm" className="me-2" />}
                {t(registering ? "auth_register" : "auth_login")}
              </Button>
              <Button
                type="button"
                variant="link"
                disabled={pending}
                onClick={this.toggleMode}
              >
                {t(registering ? "auth_login" : "auth_register")}
              </Button>
            </Stack>
          </Stack>
        </Form>
      </Stack>
    );
  }

  render() {
    return this.props.authenticated ? (
      <>{this.props.children}</>
    ) : (
      <Container className="py-4" style={{ maxWidth: "28rem" }}>
        {this.renderLogin()}
      </Container>
    );
  }
}
