// Execution aid for the test cases in qa/data. Each script follows the steps of one test case and records what the application shows.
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
    // Optional: the same cases in another engine. Switched on with ENGINE=firefox or ENGINE=webkit, so that a normal run has one record per case.
    // SCH-05 and REP-06 create a PDF, which Playwright supports in Chromium only.
    ...(process.env.ENGINE ? [{ name: `${process.env.ENGINE}-suite`, grepInvert: /CMP-0|^SCH-05 |SCH-05\b|REP-06\b/, use: { browserName: process.env.ENGINE as 'firefox' | 'webkit' } }] : []),
  ],
});
