export type AuthErrorCode =
  'auth_invalid' | 'auth_invalid_input' | 'auth_user_exists' | 'auth_rate_limit' | 'auth_error';

export abstract class AuthError extends Error {
  constructor(
    readonly code: AuthErrorCode,
    readonly status: number,
  ) {
    super(code);
    this.name = new.target.name;
  }
}

export class InvalidCredentialsError extends AuthError {
  constructor() {
    super('auth_invalid', 400);
  }
}

export class InvalidAuthInputError extends AuthError {
  constructor() {
    super('auth_invalid_input', 400);
  }
}

export class UsernameTakenError extends AuthError {
  constructor() {
    super('auth_user_exists', 400);
  }
}

export class AuthRateLimitError extends AuthError {
  constructor() {
    super('auth_rate_limit', 429);
  }
}

export class AuthRequestError extends AuthError {
  constructor(status: 400 | 403 | 404) {
    super('auth_invalid', status);
  }
}

export class AuthenticationFailedError extends AuthError {
  constructor() {
    super('auth_error', 500);
  }
}

export function authErrorFromResponse(code: unknown, status: number): AuthError | undefined {
  switch (code) {
    case 'auth_invalid':
      if (status === 400) return new InvalidCredentialsError();
      if (status === 403 || status === 404) return new AuthRequestError(status);
      break;
    case 'auth_invalid_input':
      if (status === 400) return new InvalidAuthInputError();
      break;
    case 'auth_user_exists':
      if (status === 400) return new UsernameTakenError();
      break;
    case 'auth_rate_limit':
      if (status === 429) return new AuthRateLimitError();
      break;
  }
}
