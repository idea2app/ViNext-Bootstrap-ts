import { FC, PropsWithChildren } from 'react';

import { SignForm } from './SignForm';

export type AuthGuardProps = PropsWithChildren<{ authenticated: boolean }>;

export const AuthGuard: FC<AuthGuardProps> = ({ authenticated, children }) =>
  authenticated ? children : <SignForm />;

AuthGuard.displayName = 'AuthGuard';
