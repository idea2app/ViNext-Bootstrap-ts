# ViNext-Bootstrap-ts

[React][1] project scaffold based on [TypeScript][2], [MobX][3], [Bootstrap][4], [ViNext][5], & [Serwist][6]. This project was bootstrapped with [`create-vinext-app`][7].

[![CI & CD](https://github.com/idea2app/ViNext-Bootstrap-ts/actions/workflows/deploy.yml/badge.svg)][8]

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)][9]
[![Open in Gitpod](https://gitpod.io/button/open-in-gitpod.svg)][10]

## Technology stack

- Language: [TypeScript][2] + [MDX v3][11]
- Component engine: [ViNext][5] + React
- Component suite: [Bootstrap v6][4] + [Idea React][12]
- PWA framework: [Serwist v9][6]
- State management: [MobX][3]
- CI / CD: GitHub [Actions][13] + [Vercel][14] + [Cloudflare Workers][15]

## Major examples

1. [Markdown articles](app/%5Blang%5D/article/)
2. [Editor components](app/%5Blang%5D/component/)
3. [Pagination table](app/%5Blang%5D/pagination/)
4. [Scroll list](app/%5Blang%5D/scroll-list/)
5. [Not Found page (NGO)](app/%5Blang%5D/not-found.tsx)
   - Global: https://notfound.org/
   - Chinese: https://www.dnpw.org/cn/pa-notfound.html

## Best practice

1.  Install GitHub apps in your organization or account:
    1.  [Probot settings][16]: set up Issue labels & Pull Request rules
    2.  [PR badge][17]: set up Online [VS Code][18] editor entries in Pull Request description

2.  Click the **[<kbd>Use this template</kbd>][19] button** on the top of this GitHub repository's home page, then create your own repository in the app-installed namespace above

3.  Click the **[<kbd>Open in GitHub codespaces</kbd>][9] button** on the top of ReadMe file, then an **online VS Code development environment** will be started immediately

4.  Set the deployment credentials described below in [GitHub Actions settings][20] to enable production and preview deployments.

5.  Recommend to add a [Notification step in GitHub actions][21] for your Team IM app

6.  Remind the PMs & users of your product to submit **Feature/Enhancement** requests or **Bug** reports with [Issue forms][22] instead of IM messages or Mobile Phone calls

7.  Collect all these issues into [Project kanbans][23], then create **Pull requests** & add `closes #issue_number` into its description for automation

## Getting Started

Use Node.js 22.19 or later and PNPM. First, install dependencies and run the development server:

```bash
npm i pnpm -g
pnpm install
pnpm dev
```

Open http://localhost:5173 with your browser to see the result.

### Internationalization

You can start editing the home page by modifying `app/[lang]/page.tsx`. The page auto-updates as you edit the file.

The examples are available under `/en-US`, `/zh-CN`, and `/zh-TW`. Requests without a language prefix are redirected according to `Accept-Language`.

### MDX articles

Articles live under `articles/`, with each Markdown or MDX file's assets in a same-named directory beside it. Article routes and the index are discovered at build time, so the content remains usable by other static-site generators.

### PWA installation

Production builds include a service worker and Web app manifest for PWA installation.

### API routes

[API routes][24] can be accessed on http://localhost:5173/api/hello. This endpoint can be edited in `app/api/hello/route.ts`.

The `app/api` directory is mapped to `/api/*`. Route handlers are defined in `route.ts` files.

#### Authentication

The pagination example requires sign-up or sign-in with a username and password. Its authentication endpoints are `/api/auth/signUp`, `/api/auth/signIn`, and `/api/auth/signOut`. It stores users and sessions in Neon Postgres via Drizzle. After linking the Neon project and pulling its variables into `.env.local`, apply the checked-in migrations before running the app:

```shell
pnpx neon@latest deploy
pnpm exec drizzle-kit migrate
```

The authentication flow is a simple example, not a complete production identity system. Signed-in users can sign out from the navigation menu. It does not provide password recovery or account administration.

### Third-party services

The repository examples use the public GitHub API and are subject to its rate limits. The editor uploads selected images to the public Escuela JS demo upload service; do not use it for private images.

## Learn More

To learn more about ViNext and the App Router, take a look at the following resources:

- [ViNext Documentation][25] - learn about ViNext features and deployment.
- [Next.js Documentation][26] - learn about App Router APIs.

You can check out [the ViNext GitHub repository][27] - your feedback and contributions are welcome!

## Deployment

### Environment variables

| Name                                 | File         | Description                                                                                                                                                         |
| ------------------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                       | `.env.local` | Required at startup. Use the pooled Neon connection string; configure it as a Worker secret for each Cloudflare preview or as a Vercel server environment variable. |
| `DATABASE_URL_UNPOOLED`              | `.env.local` | Optional direct Neon connection string for migrations; falls back to `DATABASE_URL`.                                                                                |
| `NEXT_PUBLIC_SITE_NAME`              | `.env.local` | Optional site name; defaults to `ViNext Bootstrap`.                                                                                                                 |
| `NEXT_PUBLIC_SITE_SUMMARY`           | `.env.local` | Optional site summary; currently declared but unused.                                                                                                               |
| `GITHUB_TOKEN`                       | `.env.local` | Optional GitHub API token. Do not expose a credential to browser code or commit it.                                                                                 |
| `VERCEL_URL`                         | -            | Deployment hostname, supplied by Vercel.                                                                                                                            |
| `VERCEL`                             | -            | Set by Vercel or the deployment workflow to select the Vercel build.                                                                                                |
| `VERCEL_TOKEN`                       | -            | GitHub Actions secret required for Vercel deployment.                                                                                                               |
| `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | -            | GitHub Actions variables required for Vercel deployment.                                                                                                            |
| `CLOUDFLARE_API_TOKEN`               | -            | GitHub Actions secret required for Cloudflare deployment.                                                                                                           |
| `CLOUDFLARE_ACCOUNT_ID`              | -            | GitHub Actions variable required for Cloudflare deployment.                                                                                                         |

Do not commit environment files or credentials. Test schema changes on a Neon branch before applying migrations to production.

### GitHub Actions

The deployment workflow runs on branch pushes and manual dispatches. It deploys the default branch to production and other branches to previews. Each provider runs independently when all of its credentials are configured:

- Vercel: add the `VERCEL_TOKEN` secret and set `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` as repository variables. The Vercel project must already exist.
- Cloudflare Workers: add the `CLOUDFLARE_API_TOKEN` secret and set `CLOUDFLARE_ACCOUNT_ID` as a repository variable. The token must have permission to deploy Workers and previews to that account.

Missing credentials skip only that provider.

### Vercel

Vercel builds with ViNext and Nitro, then deploys using the Vercel action. The Vite configuration selects Nitro when `VERCEL=1`; the workflow sets it for Vercel builds run outside Vercel.

### Cloudflare Workers

Cloudflare uses ViNext's native integration and a separate Worker Preview for each branch. Deploy locally with:

```shell
pnpm deploy
```

### Scripts

- `pnpm dev` starts the ViNext dev server.
- `pnpm build` builds the Cloudflare Worker output.
- `pnpm start` starts the Production server locally.
- `pnpm deploy` deploys the Cloudflare Worker.

[1]: https://react.dev/
[2]: https://www.typescriptlang.org/
[3]: https://mobx.js.org/
[4]: https://getbootstrap.com/
[5]: https://vinext.io/
[6]: https://serwist.pages.dev/
[7]: https://github.com/cloudflare/vinext
[8]: https://github.com/idea2app/ViNext-Bootstrap-ts/actions/workflows/deploy.yml
[9]: https://codespaces.new/idea2app/ViNext-Bootstrap-ts
[10]: https://gitpod.io/?autostart=true#https://github.com/idea2app/ViNext-Bootstrap-ts
[11]: https://mdxjs.com/
[12]: https://idea-react.pages.dev/
[13]: https://github.com/features/actions
[14]: https://vercel.com/
[15]: https://workers.cloudflare.com/
[16]: https://github.com/apps/settings
[17]: https://pullrequestbadge.com/
[18]: https://code.visualstudio.com/
[19]: https://github.com/new?template_name=ViNext-Bootstrap-ts&template_owner=idea2app
[20]: https://github.com/idea2app/ViNext-Bootstrap-ts/settings/secrets/actions
[21]: https://github.com/FreeCodeCamp-Chengdu/FreeCodeCamp-Chengdu.github.io/blob/8df9944449002758f7ec809deeb260ce08182259/.github/workflows/main.yml#L34-L63
[22]: https://github.com/idea2app/ViNext-Bootstrap-ts/issues/new/choose
[23]: https://github.com/idea2app/ViNext-Bootstrap-ts/projects
[24]: https://nextjs.org/docs/app/building-your-application/routing/route-handlers
[25]: https://github.com/cloudflare/vinext#readme
[26]: https://nextjs.org/docs/app
[27]: https://github.com/cloudflare/vinext
