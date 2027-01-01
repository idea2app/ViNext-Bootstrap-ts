import { withMcpAuth } from 'mcp-handler';

import { repositoryStore } from '@/models/Base';
import { createRepositoryMcpHandler } from '@/services/mcp';
import { mcpScope, oauthIssuer, oauthResource } from '@/services/oauth';
import { OAuthModel } from '@/services/oauth-model';
import { oauthStore } from '@/services/oauth-store';

const handler = createRepositoryMcpHandler(repositoryStore);
async function handle(request: Request) {
  const model = new OAuthModel(oauthStore, oauthResource());
  const protectedHandler = withMcpAuth(
    handler,
    async (_request, bearerToken) => {
      if (!bearerToken) return undefined;
      const token = await model.getAccessToken(bearerToken);
      if (!token || token.accessTokenExpiresAt <= new Date()) return undefined;
      return {
        token: bearerToken,
        clientId: token.client.id,
        scopes: token.scope,
        expiresAt: Math.floor(token.accessTokenExpiresAt.getTime() / 1000),
      };
    },
    { required: true, requiredScopes: [mcpScope], resourceUrl: oauthIssuer() },
  );
  const response = await protectedHandler(request);
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set(
    'Access-Control-Expose-Headers',
    'WWW-Authenticate, MCP-Session-Id, MCP-Protocol-Version',
  );
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers':
        'Authorization, Content-Type, MCP-Protocol-Version, MCP-Session-Id, Last-Event-ID',
    },
  });
}

export { handle as GET, handle as POST, handle as DELETE };
