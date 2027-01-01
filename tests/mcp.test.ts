import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

import { createRepositoryMcpHandler } from '../services/mcp.ts';

const repositories = [
  {
    full_name: 'idea2app/example',
    html_url: 'https://github.com/idea2app/example',
    description: null,
    language: 'TypeScript',
    stargazers_count: 7,
  },
];

const store = {
  loadPage: async () => ({ pageData: repositories, totalCount: 3 }),
};
const handler = createRepositoryMcpHandler(store);

async function request(method: string, params = {}) {
  const response = await handler(
    new Request('https://example.test/api/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'mcp-protocol-version': '2025-03-26',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }),
  );
  assert.equal(response.status, 200);
  const text = await response.text();
  const data = text.startsWith('event:') ? text.match(/^data: (.+)$/m)?.[1] : text;
  assert.ok(data, text);
  return JSON.parse(data);
}

test('MCP tool advertises pagination, output schema, and read-only behavior', async () => {
  const { result } = await request('tools/list');
  const [tool] = result.tools;

  assert.equal(tool.name, 'list_github_repositories');
  assert.equal(tool.inputSchema.properties.perPage.maximum, 100);
  assert.equal(tool.outputSchema.type, 'object');
  assert.equal(tool.annotations.readOnlyHint, true);
});

test('MCP tool returns a page using the requested pagination', async () => {
  const loadPage = mock.method(store, 'loadPage');
  try {
    const { result } = await request('tools/call', {
      name: 'list_github_repositories',
      arguments: { page: 2, perPage: 1 },
    });
    assert.deepEqual(loadPage.mock.calls[0].arguments, [2, 1, {}]);
    assert.deepEqual(result.structuredContent, {
      page: 2,
      perPage: 1,
      totalCount: 3,
      nextPage: 3,
      repositories,
    });
    assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
  } finally {
    loadPage.mock.restore();
  }
});

test('MCP tool rejects out-of-range pagination', async () => {
  const { result } = await request('tools/call', {
    name: 'list_github_repositories',
    arguments: { page: 1, perPage: 101 },
  });
  assert.equal(result.isError, true);
});

test('MCP tool marks the final page and reports upstream failures', async () => {
  const loadPage = mock.method(store, 'loadPage');
  try {
    const { result } = await request('tools/call', {
      name: 'list_github_repositories',
      arguments: { page: 3, perPage: 1 },
    });
    assert.equal(result.structuredContent.nextPage, null);

    loadPage.mock.mockImplementation(async () => {
      throw new Error('GitHub unavailable');
    });
    const failure = await request('tools/call', {
      name: 'list_github_repositories',
      arguments: { page: 1, perPage: 1 },
    });
    assert.equal(failure.result.isError, true);
    assert.match(failure.result.content[0].text, /GitHub unavailable/);
  } finally {
    loadPage.mock.restore();
  }
});
