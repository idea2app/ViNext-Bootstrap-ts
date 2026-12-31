import { defineConfig } from "vite";
import vinext from "vinext";
import { nitro } from "nitro/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { imagesOptimizer } from "@vinext/cloudflare/images/images-optimizer";

const { VERCEL } = process.env;

export default defineConfig({
  plugins: [
    vinext(VERCEL ? {} : { images: { optimizer: imagesOptimizer() } }),
    VERCEL
      ? nitro()
      : cloudflare({
          viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        }),
  ],
});
