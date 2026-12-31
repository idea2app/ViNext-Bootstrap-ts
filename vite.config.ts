import { resolve } from "node:path";
import { serwist } from "@serwist/vite";
import { defineConfig } from "vite";
import vinext from "vinext";
import { nitro } from "nitro/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { imagesOptimizer } from "@vinext/cloudflare/images/images-optimizer";

import { articleIndex } from "./plugins/article-index.ts";
import { mdxPlugin } from "./plugins/mdx.ts";

const { VERCEL } = process.env;
const publicDir = VERCEL
  ? ".vercel/output/static"
  : ".cloudflare/output/v1/workers/default/assets";

export default defineConfig({
  plugins: [
    articleIndex,
    mdxPlugin,
    vinext(VERCEL ? {} : { images: { optimizer: imagesOptimizer() } }),
    serwist({
      swSrc: "service-worker.ts",
      swDest: resolve(publicDir, "sw.js"),
      globDirectory: publicDir,
      injectionPoint: "self.__SW_MANIFEST",
      rollupFormat: "iife",
    }),
    VERCEL
      ? nitro()
      : cloudflare({
          viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        }),
  ],
});
