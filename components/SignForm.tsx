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
import { ChangeEvent, Component, ContextType, FormEvent, SubmitEvent } from 'react';

import { AuthModel } from '@/models/Auth';
import { AuthError, AuthenticationFailedError, UsernameTakenError } from '@/models/AuthError';
import { I18nContext } from './I18nProvider';

@observer
export class SignForm extends Component {
  static displayName = 'SignForm';
  static contextType = I18nContext;
  declare context: ContextType<typeof I18nContext>;

  store = new AuthModel();

  @observable accessor username = '';
  @observable accessor password = '';
  @observable accessor signingUp = false;
  @observable accessor error: AuthError | undefined;
  @observable accessor usernameInvalid: boolean | undefined;
  @observable accessor passwordInvalid: boolean | undefined;

  @action
  setUsername = ({ target, currentTarget }: ChangeEvent<HTMLInputElement>) => {
    this.username = target.value;

    if (this.usernameInvalid !== undefined) this.usernameInvalid = !currentTarget.validity.valid;
    if (this.error instanceof UsernameTakenError) this.error = undefined;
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
  setError = (error?: AuthError) => (this.error = error);

  submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (this.store.uploading || !event.currentTarget.checkValidity()) return;

    this.setError();
    try {
      await this.store.authenticate(this.username, this.password, this.signingUp);
      window.location.reload();
    } catch (error) {
      if (error instanceof AuthError) this.setError(error);
      else {
        console.error('Authentication failed:', error);
        this.setError(new AuthenticationFailedError());
      }
    }
  };

  signInWebAuthn = async () => {
    if (this.store.uploading) return;

    this.setError();
    try {
      await this.store.signInWebAuthn();
      window.location.reload();
    } catch (error) {
      console.error('Passkey sign in failed:', error);
      this.setError(new AuthenticationFailedError());
    }
  };

  renderSignIn() {
    const { t } = this.context!;
    const { username, password, signingUp, error } = this;
    const { uploading } = this.store;
    const usernameTaken = error instanceof UsernameTakenError;
    const usernameInvalid = this.usernameInvalid || usernameTaken;

    return (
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
              disabled={uploading > 0}
              onChange={this.setUsername}
              onBlur={this.validateUsername}
              onInvalid={this.validateUsername}
            />
          </FormFloatingLabel>
          {usernameInvalid && (
            <FormFeedback id="auth-username-feedback" className="d-block">
              {t(usernameTaken ? 'auth_user_exists' : 'auth_username_invalid')}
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
              disabled={uploading > 0}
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
          <Button type="submit" variant="solid" disabled={uploading > 0}>
            {uploading > 0 && <Spinner size="sm" className="me-2" />}
            {t(signingUp ? 'auth_signUp' : 'auth_signIn')}
          </Button>
          <Button type="button" variant="link" disabled={uploading > 0} onClick={this.toggleMode}>
            {t(signingUp ? 'auth_signIn' : 'auth_signUp')}
          </Button>
          {!signingUp && (
            <Button
              type="button"
              variant="outline"
              disabled={uploading > 0}
              onClick={this.signInWebAuthn}
            >
              {t('webauthn_signIn')}
            </Button>
          )}
        </Stack>
      </Form>
    );
  }

  render() {
    const { t } = this.context!;
    const { signingUp, error } = this;
    const usernameTaken = error instanceof UsernameTakenError;

    return (
      <Container as={Stack} gap={7} className="py-4" style={{ maxWidth: '28rem' }}>
        <h1 className="text-center mb-0">{t(signingUp ? 'auth_signUp' : 'auth_signIn')}</h1>

        {error && !usernameTaken && (
          <Alert theme="danger">
            {error.code === 'auth_invalid_input'
              ? `${t('auth_username_invalid')} ${t('auth_password_invalid')}`
              : t(error.code)}
          </Alert>
        )}
        {this.renderSignIn()}
      </Container>
    );
  }
}
