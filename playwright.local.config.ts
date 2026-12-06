import { defineConfig } from "@playwright/test";

const PORT = 8090;

/** Configuração local: usa o Chrome instalado em vez do Chromium do Playwright. */
export default defineConfig({
  testDir: "e2e",
  timeout: 150_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    viewport: { width: 390, height: 844 },
    locale: "pt-PT",
    timezoneId: "Africa/Luanda",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npx expo export -p web --clear --output-dir dist-e2e && node e2e/serve.mjs dist-e2e ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 400_000,
    reuseExistingServer: true,
  },
});
