import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('auth_users', {
  id: text().primaryKey(),
  username: text().notNull().unique(),
  passwordHash: text().notNull(),
  passwordSalt: text().notNull(),
});

export const authAttempts = pgTable('auth_attempts', {
  username: text().primaryKey(),
  count: integer().notNull(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
});

export const webAuthnCredentials = pgTable(
  'webauthn_credentials',
  {
    id: text().primaryKey(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    publicKey: text().notNull(),
    counter: bigint({ mode: 'number' }).notNull(),
    transports: jsonb().$type<string[]>().notNull(),
    aaguid: text().notNull(),
    deviceType: text().notNull(),
    backedUp: boolean().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  table => [index('webauthn_credentials_user_id_idx').on(table.userId)],
);

export const webAuthnChallenges = pgTable(
  'webauthn_challenges',
  {
    id: text().primaryKey(),
    challenge: text().notNull(),
    purpose: text().notNull(),
    userId: text(),
    origin: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
  },
  table => [index('webauthn_challenges_expires_at_idx').on(table.expiresAt)],
);
