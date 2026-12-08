/**
 * The PostgreSQL leg's preload (`npm run test:postgres`, inherited through NODE_OPTIONS): a store a test opens
 * on SQLite (`nodeDriver()` from `@jarenjs/db/node`) opens on PostgreSQL instead, at `TANGLE_TEST_POSTGRES`. The
 * tests run unchanged; only this folder's own imports see the real modules.
 */
import { registerHooks } from 'node:module';

const here = new URL('./', import.meta.url).href;
registerHooks({
  resolve(specifier, context, next) {
    if (!context.parentURL?.startsWith(here)) {
      if (specifier === '@jarenjs/db/node') return { url: here + 'node-driver.mjs', shortCircuit: true };
      if (specifier === '@jarenjs/db') return { url: here + 'db.mjs', shortCircuit: true };
    }
    return next(specifier, context);
  },
});
