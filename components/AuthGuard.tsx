'use client';

import {
  Alert,
  Button,
  Container,
  Form,
  FormControl,
  FormFeedback,
  FormField,
  FormFloatingLabel,
  FormLabel,
  Spinner,
  Stack,
} from 'idea-react';
import { action, observable } from 'mobx';
import { observer } from 'mobx-react';
import {
  ChangeEvent,
  Component,
  ContextType,
  FormEvent,
  PropsWithChildren,
  SubmitEvent,
} from 'react';

import { AuthError, AuthModel } from '@/models/Auth';
import { I18nContext } from './I18nProvider';

export type AuthGuardProps = PropsWithChildren<{ authenticated: boolean }>;

@observer
export class AuthGuard extends Component<AuthGuardProps> {
  static displayName = 'AuthGuard';
  static contextType = I18nContext;
  declare context: ContextType<typeof I18nContext>;

  store = new AuthModel();

  @observable accessor username = '';
  @observable accessor password = '';
  @observable accessor signingUp = false;
  @observable accessor pending = false;
  @observable accessor error: AuthError | undefined;
  @observable accessor usernameInvalid: boolean | undefined;
  @observable accessor passwordInvalid: boolean | undefined;

  @action
  setUsername = ({ target, currentTarget }: ChangeEvent<HTMLInputElement>) => {
    this.username = target.value;

    if (this.usernameInvalid !== undefined) this.usernameInvalid = !currentTarget.validity.valid;
    if (this.error === 'auth_user_exists') this.error = undefined;
  };

  @action
  setPassword = ({ target, currentTarget }: ChangeEvent<HTMLInputElement>) => {
    this.password = target.value;

    if (this.passwordInvalid !== undefined) this.passwordInvalid = !currentTarget.validity.valid;
  };

  @action
  validateUsername = ({ currentTarget }: FormEvent<HTMLInputElement>) =>
    (this.usernameInvalid = !currentTarget.validity.valid);

  @action
  validatePassword = ({ currentTarget }: FormEvent<HTMLInputElement>) =>
    (this.passwordInvalid = !currentTarget.validity.valid);

  @action
  toggleMode = () => {
    this.signingUp = !this.signingUp;
    this.error = undefined;
  };

  @action
  setResult(pending: boolean, error?: AuthError) {
    this.pending = pending;
    this.error = error;
  }

  submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (this.pending || !event.currentTarget.checkValidity()) return;

    this.setResult(true);
    try {
      const error = await this.store.authenticate(this.username, this.password, this.signingUp);
      if (error) this.setResult(false, error);
      else window.location.reload();
    } catch (error) {
      console.error('Authentication failed:', error);
      this.setResult(false, 'auth_error');
    }
  };

  renderSignIn() {
    if (!this.context) throw new Error('I18nProvider is missing.');
    const { t } = this.context;
    const { username, password, signingUp, pending, error } = this;
    const usernameInvalid = this.usernameInvalid || error === 'auth_user_exists';

    return (
      <Stack gap={7}>
        <h1 className="text-center mb-0">{t(signingUp ? 'auth_signUp' : 'auth_signIn')}</h1>
        {error && error !== 'auth_user_exists' && <Alert theme="danger">{t(error)}</Alert>}
        <Form className="vstack gap-7" noValidate onSubmit={this.submit}>
          <FormField>
            <FormFloatingLabel>
              <FormLabel htmlFor="auth-username" plain>
                {t('auth_username')}
              </FormLabel>
              <FormControl
                id="auth-username"
                placeholder={t('auth_username')}
                autoComplete="username"
                aria-describedby={usernameInvalid ? 'auth-username-feedback' : undefined}
                aria-invalid={usernameInvalid || undefined}
                validation={usernameInvalid ? 'invalid' : undefined}
                required
                minLength={3}
                maxLength={30}
                pattern="[a-zA-Z0-9_]{3,30}"
                value={username}
                disabled={pending}
                onChange={this.setUsername}
                onBlur={this.validateUsername}
                onInvalid={this.validateUsername}
              />
            </FormFloatingLabel>
            {usernameInvalid && (
              <FormFeedback id="auth-username-feedback" className="d-block">
                {t(error === 'auth_user_exists' ? 'auth_user_exists' : 'auth_username_invalid')}
              </FormFeedback>
            )}
          </FormField>
          <FormField>
            <FormFloatingLabel>
              <FormLabel htmlFor="auth-password" plain>
                {t('auth_password')}
              </FormLabel>
              <FormControl
                id="auth-password"
                placeholder={t('auth_password')}
                type="password"
                autoComplete={signingUp ? 'new-password' : 'current-password'}
                aria-describedby={this.passwordInvalid ? 'auth-password-feedback' : undefined}
                aria-invalid={this.passwordInvalid || undefined}
                validation={this.passwordInvalid ? 'invalid' : undefined}
                required
                minLength={8}
                maxLength={128}
                value={password}
                disabled={pending}
                onChange={this.setPassword}
                onBlur={this.validatePassword}
                onInvalid={this.validatePassword}
              />
            </FormFloatingLabel>
            {this.passwordInvalid && (
              <FormFeedback id="auth-password-feedback" className="d-block">
                {t('auth_password_invalid')}
              </FormFeedback>
            )}
          </FormField>
          <Stack direction="horizontal" gap={4} className="justify-content-center flex-wrap">
            <Button type="submit" variant="solid" disabled={pending}>
              {pending && <Spinner size="sm" className="me-2" />}
              {t(signingUp ? 'auth_signUp' : 'auth_signIn')}
            </Button>
            <Button type="button" variant="link" disabled={pending} onClick={this.toggleMode}>
              {t(signingUp ? 'auth_signIn' : 'auth_signUp')}
            </Button>
          </Stack>
        </Form>
      </Stack>
    );
  }

  render() {
    return this.props.authenticated ? (
      <>{this.props.children}</>
    ) : (
      <Container className="py-4" style={{ maxWidth: '28rem' }}>
        {this.renderSignIn()}
      </Container>
    );
  }
}
