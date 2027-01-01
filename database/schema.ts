import { integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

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

export const oauthClients = pgTable('oauth_clients', {
  id: text().primaryKey(),
  name: text().notNull(),
  redirectUris: text().array().notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull(),
});

export const oauthCodes = pgTable('oauth_codes', {
  hash: text().primaryKey(),
  clientId: text()
    .notNull()
    .references(() => oauthClients.id),
  username: text()
    .notNull()
    .references(() => users.username),
  resource: text().notNull(),
  redirectUri: text().notNull(),
  challenge: text().notNull(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
});

export const oauthTokens = pgTable('oauth_tokens', {
  accessHash: text().primaryKey(),
  refreshHash: text().unique(),
  clientId: text()
    .notNull()
    .references(() => oauthClients.id),
  username: text()
    .notNull()
    .references(() => users.username),
  resource: text().notNull(),
  accessExpiresAt: timestamp({ withTimezone: true }).notNull(),
  refreshExpiresAt: timestamp({ withTimezone: true }),
});
