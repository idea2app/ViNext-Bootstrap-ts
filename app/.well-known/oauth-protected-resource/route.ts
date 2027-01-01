import { mcpScope, oauthIssuer, oauthResource } from '@/services/oauth';

export function GET() {
  return Response.json(
    {
      resource: oauthResource(),
      authorization_servers: [oauthIssuer()],
      scopes_supported: [mcpScope],
      bearer_methods_supported: ['header'],
    },
    { headers: { 'Access-Control-Allow-Origin': '*' } },
  );
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
}
