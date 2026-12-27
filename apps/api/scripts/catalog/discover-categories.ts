import { catalogConfig } from "./catalog.config.js";

interface VtexCategory {
    id: number;
    name: string;
    children?: VtexCategory[];
}

async function main(): Promise<void> {
    let failed = false;

    for (const source of catalogConfig.sources) {
        console.log(`\n--- ${source.name} ---`);

        try {
            const response = await fetch(
                `${source.baseUrl}/api/catalog_system/pub/category/tree/1`,
                {
                    headers: {
                        Accept: "application/json",
                    },
                    signal: AbortSignal.timeout(
                        catalogConfig.requestTimeoutMs,
                    ),
                },
            );

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const categories = (await response.json()) as VtexCategory[];

            if (!Array.isArray(categories)) {
                throw new Error("Invalid category response");
            }

            console.table(
                categories.map((category) => ({
                    id: category.id,
                    department: category.name,
                    children: (category.children ?? [])
                        .slice(0, 5)
                        .map((child) => child.name)
                        .join(", "),
                })),
            );
        } catch (error: unknown) {
            console.error(`Error discovering ${source.name}:`, error);
            failed = true;
        }
    }

    if (failed) {
        process.exitCode = 1;
    }
}

main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
});
