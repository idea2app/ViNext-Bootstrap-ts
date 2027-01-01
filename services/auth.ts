import { timingSafeEqual } from 'node:crypto';
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { eq, sql } from 'drizzle-orm';
import { errors, jwtVerify, SignJWT } from 'jose';

import { database } from '@/database';
import { authAttempts, users } from '@/database/schema';
import {
  AuthRateLimitError,
  InvalidCredentialsError,
  UsernameTakenError,
} from '@/models/AuthError';
import { Minute } from 'web-utility';

export class AuthService {
  readonly sessionCookie = 'auth_session';
  private readonly sessionDuration = 7 * 24 * 60 * 60;

  private randomHex = (length: number) =>
    bytesToHex(crypto.getRandomValues(new Uint8Array(length)));

  private get signingKey() {
    const secret = process.env.JWT_SECRET;

    if (!secret || new TextEncoder().encode(secret).length < 32)
      throw new Error('JWT_SECRET must be at least 32 bytes.');

    return new TextEncoder().encode(secret);
  }

  private passwordHash = async (password: string, salt: string) =>
    bytesToHex(
      await scryptAsync(password, hexToBytes(salt), {
        N: 16384,
        r: 8,
        p: 5,
        dkLen: 32,
      }),
    );
  async getIdentity(token?: string) {
    if (!token) return null;

    const key = this.signingKey;
    try {
      const { payload } = await jwtVerify(token, key, {
        algorithms: ['HS256'],
        requiredClaims: ['sub', 'username', 'iat', 'exp'],
        maxTokenAge: this.sessionDuration,
      });
      return payload.sub && typeof payload.username === 'string'
        ? { id: payload.sub, username: payload.username }
        : null;
    } catch (error) {
      if (error instanceof errors.JOSEError) return null;

      throw error;
    }
  }

  async getSession(token?: string) {
    const identity = await this.getIdentity(token);
    return identity ? { username: identity.username } : null;
  }

  async signSession(userId: string, username: string) {
    return new SignJWT({ username })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime(`${this.sessionDuration}s`)
      .sign(this.signingKey);
  }

  async authenticate(action: 'signUp' | 'signIn', username: string, password: string) {
    void this.signingKey;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 10 * Minute);
    const [attempt] = await database
      .insert(authAttempts)
      .values({ username, count: 1, expiresAt })
      .onConflictDoUpdate({
        target: authAttempts.username,
        set: {
          count: sql`case when ${authAttempts.expiresAt} <= ${now} then 1 else ${authAttempts.count} + 1 end`,
          expiresAt: sql`case when ${authAttempts.expiresAt} <= ${now} then ${expiresAt} else ${authAttempts.expiresAt} end`,
        },
      })
      .returning();
    if (attempt.count > 10) throw new AuthRateLimitError();

    let userId: string;

    if (action === 'signUp') {
      const salt = this.randomHex(16);
      const [user] = await database
        .insert(users)
        .values({
          id: crypto.randomUUID(),
          username,
          passwordSalt: salt,
          passwordHash: await this.passwordHash(password, salt),
        })
        .onConflictDoNothing({ target: users.username })
        .returning({ id: users.id });

      if (!user) throw new UsernameTakenError();
      userId = user.id;
    } else {
      const [user] = await database.select().from(users).where(eq(users.username, username));
      const hash = await this.passwordHash(
        password,
        user?.passwordSalt ?? '00000000000000000000000000000000',
      );
      const expected = user?.passwordHash ?? '0'.repeat(64);

      if (!timingSafeEqual(hexToBytes(hash), hexToBytes(expected)) || !user)
        throw new InvalidCredentialsError();
      userId = user.id;
    }
    await database.delete(authAttempts).where(eq(authAttempts.username, username));

    const token = await this.signSession(userId, username);
    return { token } as const;
  }

  sessionHeader(token: string, secure: boolean, maxAge = this.sessionDuration) {
    return `${this.sessionCookie}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
  }
}

export const authService = new AuthService();
