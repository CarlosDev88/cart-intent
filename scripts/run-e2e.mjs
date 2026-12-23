import { lookup } from "node:dns/promises";
import { spawnSync } from "node:child_process";

const baseURL = new URL(
    process.env.E2E_BASE_URL ?? "http://web:5173",
);

if (baseURL.hostname === "web") {
    const { address } = await lookup("web", { family: 4 });
    baseURL.hostname = address;
}

console.log(`E2E base URL: ${baseURL}`);

const result = spawnSync(
    "corepack",
    ["pnpm", "exec", "playwright", "test", ...process.argv.slice(2)],
    {
        stdio: "inherit",
        env: {
            ...process.env,
            E2E_BASE_URL: baseURL.toString(),
        },
    },
);

if (result.error) {
    throw result.error;
}

process.exit(result.status ?? 1);