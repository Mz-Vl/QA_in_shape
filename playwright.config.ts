import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT) || 4173;
const isCI = !!process.env.CI;

/**
 * Local runs may use a preinstalled Chromium of another Playwright version
 * (PW_CHROMIUM_PATH). CI installs the matching browser and leaves it unset.
 */
const launchOptions = process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {};

export default defineConfig({
    testDir: './tests',
    fullyParallel: true,
    // A stray test.only must never silently skip the rest of the suite in CI.
    forbidOnly: isCI,
    // One retry in CI surfaces flaky tests in the report ("flaky") instead of hiding them locally.
    retries: isCI ? 1 : 0,
    reporter: isCI
        ? [['github'], ['html', { open: 'never' }]]
        : [['list'], ['html', { open: 'never' }]],

    use: {
        baseURL: `http://localhost:${PORT}`,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        launchOptions
    },

    projects: [
        // Topic content validation (no browser): schema, unique ids, answers, code syntax.
        { name: 'content', testDir: './tests/content' },

        // Pure logic (spaced repetition, daily queue, code checking) in Node.
        { name: 'unit', testDir: './tests/unit' },

        // E2E on desktop and on a phone (both Chromium to keep CI fast).
        { name: 'desktop-chrome', testDir: './tests/e2e', use: { ...devices['Desktop Chrome'], launchOptions } },
        { name: 'mobile-chrome', testDir: './tests/e2e', use: { ...devices['Pixel 7'], launchOptions } }
    ],

    webServer: {
        command: 'node scripts/serve.js',
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !isCI,
        env: { PORT: String(PORT) }
    }
});
