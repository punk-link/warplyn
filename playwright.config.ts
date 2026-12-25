import { defineConfig } from "@playwright/test";

export default defineConfig(
    {
        testDir: "./e2e",
        testIgnore: "**/electron-*.spec.ts",
        fullyParallel: false,
        workers: 1,
        outputDir: "test-results/browser",
        preserveOutput: "failures-only",
        reporter: "line",
        use: {
            baseURL: "http://127.0.0.1:5173",
            screenshot: "only-on-failure",
            trace: "retain-on-failure",
            video: "off",
        },
        webServer: [
            {
                command: "tsx --conditions=development packages/server/test-support/e2e-service.ts",
                url: "http://127.0.0.1:8787/api/health",
                reuseExistingServer: false,
                env: {
                    WARPLYN_DATA_DIR: ".e2e-data",
                    WARPLYN_SERVER_HOST: "127.0.0.1",
                    WARPLYN_SERVER_PORT: "8787",
                    WARPLYN_WEB_ORIGIN: "http://127.0.0.1:5173",
                },
            },
            {
                command: "npm exec --workspace @skladno/web -- vite build && " +
                "npm exec --workspace @skladno/web -- vite preview --host 127.0.0.1 --port 5173 --strictPort",
                timeout: 120_000,
                url: "http://127.0.0.1:5173",
                reuseExistingServer: false,
            },
        ],
    }
);
