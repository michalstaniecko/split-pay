import { z } from 'zod';

/**
 * On the web, zod runs without JIT. The CSP has no 'unsafe-eval' (#161), so zod's
 * `new Function("")` probe would be refused anyway; under `jitless` zod skips the probe,
 * so the console stays free of an expected `script-src 'eval'` violation and any
 * `Refused to …` message points at a real problem. zod reads this when a schema is
 * built, so it must run before @split-pay/shared is imported (first import in index.ts).
 */
z.config({ jitless: true });
