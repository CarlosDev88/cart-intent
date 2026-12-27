import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { prisma } from "../../src/infrastructure/database/prisma.js";
import { catalogConfig } from "./catalog.config.js";
import { catalogSnapshotSchema } from "./schemas/catalog-snapshot.schema.js";

const apiDirectory = fileURLToPath(
    new URL("../../", import.meta.url),
);

async function isCompleteCatalog(path: string): Promise<boolean> {
    try {
        const file = new URL(path, import.meta.url);
        const content = await readFile(file, "utf8");

        const products = catalogSnapshotSchema.parse(
            JSON.parse(content),
        );

        const uniqueIds = new Set(
            products.map(
                (product) => `${product.source}:${product.externalId}`,
            ),
        );

        return (
            uniqueIds.size === products.length &&
            catalogConfig.sources.every(
                (source) =>
                    products.filter(
                        (product) => product.source === source.name,
                    ).length === source.targetProducts,
            )
        );
    } catch {
        return false;
    }
}

function runScript(
    script: string,
    args: string[] = [],
): void {
    execFileSync(
        "corepack",
        ["pnpm", "exec", "tsx", `scripts/catalog/${script}`, ...args],
        {
            cwd: apiDirectory,
            stdio: "inherit",
            timeout: 120000,
        },
    );
}

async function main(): Promise<void> {
    const existingProducts = await prisma.product.count();

    if (existingProducts > 0) {
        console.log(
            `Catalog already initialized: ${existingProducts} products`,
        );

        return;
    }

    const fallbackOnly =
        process.env.CATALOG_SEED_MODE === "fallback";

    if (!fallbackOnly) {
        if (!(await isCompleteCatalog("./data/products.json"))) {
            try {
                console.log("Extracting catalog from external sources...");

                runScript("extract-products.ts");
            } catch {
                console.warn("External catalog extraction failed");
            }
        }

        if (await isCompleteCatalog("./data/products.json")) {
            console.log("Importing extracted catalog...");

            runScript("import-products.ts");
            return;
        }
    }

    console.warn("Using fallback catalog...");

    if (!(await isCompleteCatalog(
        "./fixtures/catalog-fallback.json",
    ))) {
        throw new Error("Fallback catalog is invalid or incomplete");
    }

    runScript("import-products.ts", ["--fallback"]);
}

main()
    .catch((error: unknown) => {
        console.error("Catalog initialization failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
