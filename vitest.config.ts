import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['api/src/**/*.spec.ts', 'api/test/**/*.e2e-spec.ts'],
  },
});
