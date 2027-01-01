import { oauthIssuer, oauthResource } from '@/services/oauth';
import { version } from '@/package.json';

export function GET() {
  return Response.json(
    {
      $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
      name: 'io.github.idea2app/vinext-bootstrap',
      title: 'ViNext Bootstrap repositories',
      description: 'Browse public idea2app GitHub repositories with user authorization.',
      version,
      websiteUrl: oauthIssuer(),
      repository: {
        source: 'github',
        url: 'https://github.com/idea2app/ViNext-Bootstrap-ts',
      },
      remotes: [
        {
          type: 'streamable-http',
          url: oauthResource(),
          supportedProtocolVersions: ['2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26'],
        },
      ],
    },
    { headers: { 'Content-Type': 'application/mcp-server-card+json' } },
  );
}
