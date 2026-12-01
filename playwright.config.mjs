// Mobile layout tests. `npm test` runs headless; `npm run test:headed` lets you watch.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'test-results/report' }]],
  outputDir: 'test-results/artifacts',
  timeout: 120_000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    // The app honours reduced motion, so the springs don't make Playwright
    // wait for every button to settle. Layout is identical either way.
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'python3 -m http.server 4173 --bind 127.0.0.1 --directory web',
    url: 'http://127.0.0.1:4173/',
    reuseExistingServer: true,
  },
  projects: [
    // The narrowest phones still in use (older Android, iPhone 5/SE 1st gen).
    { name: 'small-320', use: { ...devices['Galaxy S8'], viewport: { width: 320, height: 640 } } },
    { name: 'galaxy-360', use: { ...devices['Galaxy S8'] } },
    { name: 'iphone-se', use: { ...devices['iPhone SE'] } },          // WebKit, 375 wide
    { name: 'iphone-14', use: { ...devices['iPhone 14'] } },          // WebKit, 390 wide
    { name: 'pixel-7', use: { ...devices['Pixel 7'] } },              // 412 wide
    { name: 'ipad-mini', use: { ...devices['iPad Mini'] } },          // WebKit, 768 wide
  ],
});
