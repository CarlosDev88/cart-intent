import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
    testDir: "./tests/e2e",
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,

    reporter: [
        ["list"],
        ["html", { open: "never" }],
    ],

    use: {
        baseURL: process.env.E2E_BASE_URL ?? "http://web:5173",
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
        video: "retain-on-failure",
    },

    projects: [
        {
            name: "chromium",
            use: {
                ...devices["Desktop Chrome"],
                viewport: {
                    width: 1440,
                    height: 900,
                },
            },
        },
        {
            name: "tablet",
            use: {
                ...devices["Pixel 7"],
                browserName: "chromium",
                viewport: {
                    width: 820,
                    height: 1180,
                },
                screen: {
                    width: 820,
                    height: 1180,
                },
            },
        },
        {
            name: "mobile",
            use: {
                ...devices["Pixel 7"],
                viewport: {
                    width: 375,
                    height: 667,
                },
                screen: {
                    width: 375,
                    height: 667,
                },
            },
        },
    ],
});