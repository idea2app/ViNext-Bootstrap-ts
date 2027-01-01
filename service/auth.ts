import { timingSafeEqual } from 'node:crypto';
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { and, eq, gt, sql } from 'drizzle-orm';

import { database } from '@/database';
import { authAttempts, sessions, users } from '@/database/schema';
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

  private tokenHash = async (token: string) =>
    bytesToHex(
      new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))),
    );
  private passwordHash = async (password: string, salt: string) =>
    bytesToHex(
      await scryptAsync(password, hexToBytes(salt), {
        N: 16384,
        r: 8,
        p: 5,
        dkLen: 32,
      }),
    );
  async getSession(token?: string) {
    if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;

    const [session] = await database
      .select({ username: users.username })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(
        and(
          eq(sessions.tokenHash, await this.tokenHash(token)),
          gt(sessions.expiresAt, new Date()),
        ),
      );
    return session ?? null;
  }

  async signOut(token?: string) {
    if (!token || !/^[0-9a-f]{64}$/.test(token)) return;

    await database.delete(sessions).where(eq(sessions.tokenHash, await this.tokenHash(token)));
  }

  async authenticate(action: 'signUp' | 'signIn', username: string, password: string) {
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

    const token = this.randomHex(32);

    await database.insert(sessions).values({
      tokenHash: await this.tokenHash(token),
      userId,
      expiresAt: new Date(Date.now() + this.sessionDuration * 1000),
    });
    return { token } as const;
  }

  sessionHeader(token: string, secure: boolean, maxAge = this.sessionDuration) {
    return `${this.sessionCookie}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
  }
}

export const authService = new AuthService();
