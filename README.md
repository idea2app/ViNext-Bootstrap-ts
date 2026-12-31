# ViNext-Bootstrap-ts

This TypeScript App Router project was created with [create-vinext-app][1] for Cloudflare Workers.

## Getting started

Use Node.js 22.19 or later and PNPM:

```sh
pnpm install
pnpm dev
```

## Scripts

- `pnpm dev` starts the ViNext dev server.
- `pnpm build` builds the Cloudflare Worker output.
- `pnpm start` previews the built Worker locally.
- `pnpm deploy` deploys the Cloudflare Worker.

## GitHub Actions deployment

The deployment workflow runs on branch pushes and manual dispatches. It deploys
the default branch to production and other branches to previews. Each provider
runs independently when all of its credentials are configured:

- Vercel: add the `VERCEL_TOKEN` secret and set `VERCEL_ORG_ID` and
  `VERCEL_PROJECT_ID` as repository variables. The Vercel project
  must already exist.
- Cloudflare Workers: add the `CLOUDFLARE_API_TOKEN` secret and set
  `CLOUDFLARE_ACCOUNT_ID` as a repository variable. The token must
  have permission to deploy Workers and previews to that account.

Vercel builds with ViNext and Nitro, then deploys using Vercel action.
Cloudflare uses ViNext's native integration and a separate Worker Preview for
each branch; its Vite plugin v2 requires `cf` rather than Wrangler action.
Missing credentials skip only that provider. The Vite configuration selects
Nitro when `VERCEL=1`; the workflow sets it for Vercel builds run outside Vercel.

[1]: https://github.com/cloudflare/vinext
