import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parse } from 'yaml';
import { z } from 'zod';

test('agent skill index matches the published skill and its digest', async () => {
  const index = z
    .object({
      skills: z.array(
        z.object({
          name: z.string(),
          description: z.string(),
          url: z.string(),
          digest: z.string(),
        }),
      ),
    })
    .parse(
      JSON.parse(
        await readFile(
          new URL('../public/.well-known/agent-skills/index.json', import.meta.url),
          'utf8',
        ),
      ),
    );
  const [skill] = index.skills;
  assert.equal(skill.url, '/.well-known/agent-skills/github-repositories/SKILL.md');
  const content = await readFile(
    new URL('../public/.well-known/agent-skills/github-repositories/SKILL.md', import.meta.url),
  );
  assert.equal(skill.digest, `sha256:${createHash('sha256').update(content).digest('hex')}`);
  const [, frontmatter] = content.toString('utf8').split(/---\r?\n/);
  const metadata = z
    .object({ name: z.string(), description: z.string() })
    .parse(parse(frontmatter));
  assert.equal(metadata.name, skill.name);
  assert.equal(metadata.description, skill.description);
});
