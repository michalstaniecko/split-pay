import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import './zod-config.web';

describe('zod config on the web', () => {
  it('turns JIT off, so zod never probes `new Function` under the CSP', () => {
    expect(z.config().jitless).toBe(true);
  });
});
