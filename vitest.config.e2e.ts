import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // ConfigModule prefers real environment variables over .env, so the app
    // under test connects to the test database.
    env: { DATABASE_URL: getTestDatabaseUrl() },
  },
});

/**
 * E2E tests may write or delete data, so they must never fall back to the
 * development database.
 */
function getTestDatabaseUrl(): string {
  const url =
    process.env.TEST_DATABASE_URL ??
    config({ processEnv: {}, quiet: true }).parsed?.TEST_DATABASE_URL;

  if (!url || !URL.canParse(url) || !new URL(url).pathname.endsWith('_test')) {
    throw new Error(
      'TEST_DATABASE_URL must be set to a database whose name ends in "_test"',
    );
  }
  return url;
}
