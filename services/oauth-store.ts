import { eq } from 'drizzle-orm';

import { database } from '@/database';
import { oauthClients, oauthCodes, oauthTokens } from '@/database/schema';

export class OAuthStore {
  async addClient(client: typeof oauthClients.$inferInsert) {
    await database.insert(oauthClients).values(client);
  }

  async getClient(id: string) {
    const [client] = await database.select().from(oauthClients).where(eq(oauthClients.id, id));
    return client;
  }

  async addCode(code: typeof oauthCodes.$inferInsert) {
    await database.insert(oauthCodes).values(code);
  }

  async getCode(hash: string) {
    const [code] = await database.select().from(oauthCodes).where(eq(oauthCodes.hash, hash));
    return code;
  }

  async deleteCode(hash: string) {
    const deleted = await database.delete(oauthCodes).where(eq(oauthCodes.hash, hash)).returning();
    return deleted.length === 1;
  }

  async addToken(token: typeof oauthTokens.$inferInsert) {
    await database.insert(oauthTokens).values(token);
  }

  async getAccessToken(hash: string) {
    const [token] = await database
      .select()
      .from(oauthTokens)
      .where(eq(oauthTokens.accessHash, hash));
    return token;
  }

  async getRefreshToken(hash: string) {
    const [token] = await database
      .select()
      .from(oauthTokens)
      .where(eq(oauthTokens.refreshHash, hash));
    return token;
  }

  async deleteRefreshToken(hash: string) {
    const deleted = await database
      .delete(oauthTokens)
      .where(eq(oauthTokens.refreshHash, hash))
      .returning();
    return deleted.length === 1;
  }
}

export const oauthStore = new OAuthStore();
