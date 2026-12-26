// Playwright configuration. All URLs and credentials come from .env (src/fixtures/env.js).
const { defineConfig, devices } = require('@playwright/test');
const env = require('./src/fixtures/env');

const viewport = { width: 1366, height: 900 };
const ci = Boolean(process.env.CI);

module.exports = defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: ci ? 2 : 3,
  retries: ci ? 1 : 0,
  forbidOnly: ci,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/results.json' }], ...(ci ? [['github']] : [])],
  use: {
    baseURL: env.baseURL,
    testIdAttribute: 'data-test',
    viewport,
    // No trace or video leaves the machine: a trace stores typed values and tokens (ADR 0001 v1.2).
    trace: ci ? 'off' : 'retain-on-failure',
    video: 'off',
    screenshot: ci ? 'off' : 'only-on-failure',
  },
  projects: [
    // "account" is API only; "setup" needs the UI. The API tests depend on "account" alone (CI runs them without a browser).
    { name: 'account', testMatch: /account\.setup\.js/ },
    { name: 'setup', testMatch: /auth\.setup\.js/, dependencies: ['account'] },
    { name: 'api', testMatch: /tests[\\/]api[\\/].*\.api\.spec\.js/, dependencies: ['account'] },
    { name: 'chromium', testMatch: /tests[\\/]ui[\\/].*\.ui\.spec\.js/, dependencies: ['setup'], use: { ...devices['Desktop Chrome'], viewport } },
    { name: 'firefox', testMatch: /tests[\\/]ui[\\/].*\.ui\.spec\.js/, dependencies: ['setup'], grep: /@P1/, grepInvert: /@chromium-only/, use: { ...devices['Desktop Firefox'], viewport } },
    { name: 'webkit', testMatch: /tests[\\/]ui[\\/].*\.ui\.spec\.js/, dependencies: ['setup'], grep: /@P1/, grepInvert: /@chromium-only/, use: { ...devices['Desktop Safari'], viewport } },
  ],
});
