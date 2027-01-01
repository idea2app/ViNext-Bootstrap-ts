import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server';
import { isoBase64URL } from '@simplewebauthn/server/helpers';
import { and, eq, gt, lte, sql } from 'drizzle-orm';

import { database } from '@/database';
import { authAttempts, users, webAuthnChallenges, webAuthnCredentials } from '@/database/schema';
import { AuthRateLimitError, InvalidCredentialsError } from '@/models/AuthError';
import { authService } from './auth';

type Identity = { id: string; username: string };
type Purpose = 'registration' | 'authentication';

export class WebAuthnService {
  readonly challengeCookie = 'webauthn_challenge';
  private readonly challengeDuration = 5 * 60;

  private async createChallenge(
    challenge: string,
    purpose: Purpose,
    origin: string,
    userId?: string,
  ) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 60_000);
    const [attempt] = await database
      .insert(authAttempts)
      .values({ username: '$webauthn', count: 1, expiresAt })
      .onConflictDoUpdate({
        target: authAttempts.username,
        set: {
          count: sql`case when ${authAttempts.expiresAt} <= ${now} then 1 else ${authAttempts.count} + 1 end`,
          expiresAt: sql`case when ${authAttempts.expiresAt} <= ${now} then ${expiresAt} else ${authAttempts.expiresAt} end`,
        },
      })
      .returning();
    if (attempt.count > 1000) throw new AuthRateLimitError();
    await database.delete(webAuthnChallenges).where(lte(webAuthnChallenges.expiresAt, now));
    const id = isoBase64URL.fromBuffer(crypto.getRandomValues(new Uint8Array(32)));
    await database.insert(webAuthnChallenges).values({
      id,
      challenge,
      purpose,
      origin,
      userId,
      expiresAt: new Date(now.getTime() + this.challengeDuration * 1000),
    });
    return id;
  }

  private async consumeChallenge(id: string, purpose: Purpose, origin: string, userId?: string) {
    const [challenge] = await database
      .delete(webAuthnChallenges)
      .where(
        and(
          eq(webAuthnChallenges.id, id),
          eq(webAuthnChallenges.purpose, purpose),
          eq(webAuthnChallenges.origin, origin),
          gt(webAuthnChallenges.expiresAt, new Date()),
        ),
      )
      .returning();
    if (!challenge || (purpose === 'registration' && challenge.userId !== userId))
      throw new InvalidCredentialsError();
    return challenge.challenge;
  }

  challengeHeader(id: string, secure: boolean, maxAge = this.challengeDuration) {
    return `${this.challengeCookie}=${id}; Path=/api/webauthn; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
  }

  async registrationOptions(identity: Identity, origin: string) {
    const credentials = await this.list(identity.id);
    const options = await generateRegistrationOptions({
      rpName: new URL(origin).hostname,
      rpID: new URL(origin).hostname,
      userName: identity.username,
      userID: new TextEncoder().encode(identity.id),
      excludeCredentials: credentials.map(({ id }) => ({ id })),
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    });
    const id = await this.createChallenge(options.challenge, 'registration', origin, identity.id);
    return { options, id };
  }

  async authenticationOptions(origin: string) {
    const options = await generateAuthenticationOptions({
      rpID: new URL(origin).hostname,
      userVerification: 'required',
    });
    const id = await this.createChallenge(options.challenge, 'authentication', origin);
    return { options, id };
  }

  async list(userId: string) {
    return database
      .select({
        id: webAuthnCredentials.id,
        aaguid: webAuthnCredentials.aaguid,
        deviceType: webAuthnCredentials.deviceType,
        backedUp: webAuthnCredentials.backedUp,
        createdAt: webAuthnCredentials.createdAt,
      })
      .from(webAuthnCredentials)
      .where(eq(webAuthnCredentials.userId, userId));
  }

  async delete(userId: string, id: string) {
    await database
      .delete(webAuthnCredentials)
      .where(and(eq(webAuthnCredentials.userId, userId), eq(webAuthnCredentials.id, id)));
  }

  async signUp(identity: Identity, origin: string, id: string, response: RegistrationResponseJSON) {
    const expectedChallenge = await this.consumeChallenge(id, 'registration', origin, identity.id);
    const { verified, registrationInfo } = await this.verify(() =>
      verifyRegistrationResponse({
        response,
        expectedChallenge,
        expectedOrigin: origin,
        expectedRPID: new URL(origin).hostname,
        requireUserVerification: true,
      }),
    );
    if (!verified || !registrationInfo) throw new InvalidCredentialsError();
    const { credential, aaguid, credentialDeviceType, credentialBackedUp } = registrationInfo;
    await database.insert(webAuthnCredentials).values({
      id: credential.id,
      userId: identity.id,
      publicKey: isoBase64URL.fromBuffer(credential.publicKey),
      counter: credential.counter,
      transports: credential.transports ?? [],
      aaguid,
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
    });
  }

  async signIn(origin: string, id: string, response: AuthenticationResponseJSON) {
    const expectedChallenge = await this.consumeChallenge(id, 'authentication', origin);
    const [result] = await database
      .select({ credential: webAuthnCredentials, user: users })
      .from(webAuthnCredentials)
      .innerJoin(users, eq(users.id, webAuthnCredentials.userId))
      .where(eq(webAuthnCredentials.id, response.id));
    if (!result) throw new InvalidCredentialsError();
    const { credential, user } = result;
    const verification = await this.verify(() =>
      verifyAuthenticationResponse({
        response,
        expectedChallenge,
        expectedOrigin: origin,
        expectedRPID: new URL(origin).hostname,
        requireUserVerification: true,
        credential: {
          id: credential.id,
          publicKey: isoBase64URL.toBuffer(credential.publicKey),
          counter: credential.counter,
          transports: credential.transports,
        },
      }),
    );
    if (!verification.verified) throw new InvalidCredentialsError();
    const [updated] = await database
      .update(webAuthnCredentials)
      .set({
        counter: verification.authenticationInfo.newCounter,
        backedUp: verification.authenticationInfo.credentialBackedUp,
      })
      .where(
        and(
          eq(webAuthnCredentials.id, credential.id),
          eq(webAuthnCredentials.counter, credential.counter),
        ),
      )
      .returning({ id: webAuthnCredentials.id });
    if (!updated) throw new InvalidCredentialsError();
    return authService.signSession(user.id, user.username);
  }

  private async verify<T>(verify: () => Promise<T>) {
    try {
      return await verify();
    } catch (error) {
      const failure = new InvalidCredentialsError();
      failure.cause = error;
      throw failure;
    }
  }
}

export const webAuthnService = new WebAuthnService();
