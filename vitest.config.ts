import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Plain-Node data tests: Phaser needs a browser, so map/art modules get a harmless stub.
export default defineConfig({
  resolve: { alias: { phaser: fileURLToPath(new URL('./tests/phaserStub.ts', import.meta.url)) } },
  test: { include: ['tests/**/*.test.ts'] },
});
