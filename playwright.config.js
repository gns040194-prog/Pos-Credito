// Testes do app com dados simulados (sem internet de verdade): rodam antes de cada publicação.
// Rodar no computador: npm test
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:4174', trace: 'off', serviceWorkers: 'block', ...devices['Pixel 7'] },
  webServer: {
    command: 'npm run build:test && npx vite preview --outDir dist-test --port 4174 --strictPort',
    url: 'http://localhost:4174',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
