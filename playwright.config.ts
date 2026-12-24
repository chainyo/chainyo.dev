import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4338";
export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  use: {
    baseURL,
    // Keep the CSS viewport size. Reduce the pixel count for software rendering.
    deviceScaleFactor: process.env.CI ? 0.5 : 1,
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    },
  },
  webServer: {
    command: (process.env.CI ? "" : "bun run build && ") +
      "bun run wrangler dev --local --ip 127.0.0.1 --port 4338 --inspector-port 0",
    url: baseURL,
  },
});
