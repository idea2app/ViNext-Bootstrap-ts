import { mcpScope, oauthIssuer } from '@/services/oauth';

export function GET() {
  const issuer = oauthIssuer();
  return Response.json(
    {
      issuer,
      authorization_endpoint: `${issuer}/oauth/authorize`,
      token_endpoint: `${issuer}/api/oauth/token`,
      registration_endpoint: `${issuer}/api/oauth/register`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      token_endpoint_auth_methods_supported: ['none'],
      code_challenge_methods_supported: ['S256'],
      scopes_supported: [mcpScope],
      authorization_response_iss_parameter_supported: true,
    },
    { headers: { 'Access-Control-Allow-Origin': '*' } },
  );
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
}
