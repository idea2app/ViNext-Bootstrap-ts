import { createMcpHandler } from 'mcp-handler';
import type { GitRepository, RepositoryFilter } from 'mobx-github';
import { z } from 'zod';

import packageInfo from '../package.json' with { type: 'json' };

const repositorySchema = z.object({
  full_name: z.string(),
  html_url: z.string(),
  description: z.string().nullable(),
  language: z.string().nullable(),
  stargazers_count: z.number(),
});

const outputSchema = z.object({
  page: z.number().int().positive(),
  perPage: z.number().int().positive(),
  totalCount: z.number().int().nonnegative(),
  nextPage: z.number().int().positive().nullable(),
  repositories: z.array(repositorySchema),
});

type RepositorySummary = Pick<
  GitRepository,
  'full_name' | 'html_url' | 'description' | 'language' | 'stargazers_count'
>;
type RepositoryPageSource = {
  loadPage: (
    page: number,
    perPage: number,
    filter: RepositoryFilter,
  ) => Promise<{ pageData: RepositorySummary[]; totalCount: number }>;
};

export const createRepositoryMcpHandler = (repositoryStore: RepositoryPageSource) =>
  createMcpHandler(
    server => {
      server.registerTool(
        'list_github_repositories',
        {
          title: 'List GitHub repositories',
          description:
            'List a page of public idea2app GitHub repositories, ordered by most recently pushed. Use nextPage to retrieve the following page.',
          inputSchema: z.object({
            page: z.number().int().min(1).default(1).describe('One-based page number.'),
            perPage: z.number().int().min(1).max(100).default(10).describe('Results per page.'),
          }),
          outputSchema,
          annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: true,
          },
        },
        async ({ page, perPage }) => {
          const { pageData, totalCount } = await repositoryStore.loadPage(page, perPage, {});
          const result = {
            page,
            perPage,
            totalCount,
            nextPage: page * perPage < totalCount ? page + 1 : null,
            repositories: pageData.map(
              ({ full_name, html_url, description, language, stargazers_count }) => ({
                full_name,
                html_url,
                description,
                language,
                stargazers_count,
              }),
            ),
          };
          return {
            structuredContent: result,
            content: [{ type: 'text', text: JSON.stringify(result) }],
          };
        },
      );
    },
    {
      serverInfo: { name: 'vinext-bootstrap-repositories', version: packageInfo.version },
      instructions: 'Use list_github_repositories to browse public idea2app repositories.',
    },
  );
