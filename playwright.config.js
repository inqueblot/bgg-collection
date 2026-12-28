import { defineConfig } from '@playwright/test';

const PORT = 5175;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'msedge', // Uses the installed Edge, so no browser download.
    screenshot: 'on', // Saved in test-results/ for a quick look.
  },
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
  },
});
