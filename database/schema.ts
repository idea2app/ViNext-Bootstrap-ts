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
