import { resolve } from "node:path";
import { normalizePath, type Plugin } from "vite";

import { pageListOf } from "../lib/SSG.ts";

export const articleIndex: Plugin = {
  name: "article-index",
  resolveId(id) {
    if (id === "virtual:article-index") return "\0virtual:article-index";
  },
  async load(id) {
    if (id !== "\0virtual:article-index") return;

    this.addWatchFile(resolve("articles"));

    return `export default ${JSON.stringify(await Array.fromAsync(pageListOf("", "articles")))};`;
  },
  configureServer(server) {
    const directory = normalizePath(resolve("articles")) + "/";

    server.watcher.add(directory);
    server.watcher.on("all", (event, file) => {
      if (
        !normalizePath(file).startsWith(directory) ||
        !/\.(md|mdx)$/i.test(file)
      )
        return;

      if (event !== "add" && event !== "unlink" && event !== "change")
        return;

      const module = server.moduleGraph.getModuleById(
        "\0virtual:article-index",
      );
      if (module) server.moduleGraph.invalidateModule(module);

      server.ws.send({ type: "full-reload" });
    });
  },
};
