// Execution aid for the manual test suite. Each script follows the steps of one test case and records what the application shows.
import { defineConfig, devices } from '@playwright/test';

const browser = (name: string, id: string, use: object) => ({ name, grep: new RegExp(`^${id} |${id}\\b`), use });
export default defineConfig({
  testDir: '.', testMatch: '*.spec.ts', outputDir: `../../.qa-tmp/playwright-${process.env.PORT_BASE ?? 0}`, fullyParallel: true, workers: Number(process.env.WORKERS ?? 5), retries: 0, timeout: 150_000,
  reporter: [['line']],
  use: { viewport: { width: 1280, height: 860 }, timezoneId: 'Asia/Karachi', locale: 'en-US', actionTimeout: 15_000, navigationTimeout: 30_000, acceptDownloads: true },
  projects: [
    { name: 'chromium', grepInvert: /CMP-0/, use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 } } },
    browser('chrome', 'CMP-01', { channel: 'chrome' }), browser('edge', 'CMP-02', { channel: 'msedge' }),
    browser('firefox', 'CMP-03', { browserName: 'firefox' }), browser('webkit', 'CMP-04', { browserName: 'webkit' }),
  ],
});
