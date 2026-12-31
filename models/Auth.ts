import { HTTPError } from 'koajax';

import { ownClient } from './Base';

export type AuthError =
  'auth_invalid' | 'auth_invalid_input' | 'auth_user_exists' | 'auth_rate_limit' | 'auth_error';

const authErrors: AuthError[] = [
  'auth_invalid',
  'auth_invalid_input',
  'auth_user_exists',
  'auth_rate_limit',
  'auth_error',
];

export class AuthModel {
  async signOut() {
    await ownClient.post('auth/signOut');
  }

  async authenticate(
    username: string,
    password: string,
    signingUp: boolean,
  ): Promise<AuthError | undefined> {
    try {
      await ownClient.post(`auth/${signingUp ? 'signUp' : 'signIn'}`, {
        username,
        password,
      });
    } catch (error) {
      if (
        !(error instanceof HTTPError) ||
        (error.response.status !== 400 && error.response.status !== 429)
      )
        throw error;

      const body: unknown = error.response.body;
      const code = body && typeof body === 'object' && 'error' in body ? body.error : undefined;
      return authErrors.find(item => item === code) ?? 'auth_error';
    }
  }
}
