---
name: github-repositories
description: Browse idea2app's public GitHub repositories with the authenticated MCP pagination tool. Use when listing repositories, their descriptions, languages, or star counts.
---

# Browse GitHub repositories

1. Connect an MCP client to `/api/mcp` on this website's origin using Streamable HTTP.
2. Follow the OAuth discovery challenge and ask the user to sign in and approve `repositories:read`.
3. Call `list_github_repositories` with a one-based `page` and `perPage` between 1 and 100.
4. Read `repositories` from the structured result. Use `nextPage` to continue until it is null.

The tool returns public repositories ordered by most recently pushed. GitHub API rate limits and repository changes can affect subsequent pages. Do not ask the user to disclose their password or paste access tokens into chat.
