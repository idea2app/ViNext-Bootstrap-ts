import { bindings, defineConfig, defineWorker } from 'cf/config';

export default defineConfig({
  worker: defineWorker(({ mode }) => ({
    name: 'vinext-bootstrap-ts',
    entrypoint: 'vinext/server/fetch-handler',
    compatibilityDate: '2026-12-31',
    // Work around cloudflare/workers-sdk#16381 in local development.
    compatibilityFlags:
      mode === 'development' ? ['nodejs_compat', 'legacy_module_registry'] : ['nodejs_compat'],
    assets: {
      htmlHandling: 'none',
      notFoundHandling: 'none',
      runWorkerFirst: ['/*', '!/_next/static/*', '!/*/_next/static/*', '!/sw.js'],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      DATABASE_URL: bindings.secret(),
      JWT_SECRET: bindings.secret(),
      WEBAUTHN_ORIGIN: bindings.secret(),
    },
  })),
});
