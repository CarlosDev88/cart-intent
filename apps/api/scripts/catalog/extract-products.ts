import { mkdir, writeFile } from "node:fs/promises";

import { catalogConfig } from "./catalog.config.js";
import { fetchProducts } from "./vtex.client.js";
import { normalizeProduct } from "./catalog.normalizer.js";
import { vtexProductSchema } from "./schemas/vtex-product.schema.js";
import type { CatalogProduct } from "./catalog.types.js";

const MAX_PAGES_PER_DEPARTMENT = 20;

async function main(): Promise<void> {
    const products = new Map<string, CatalogProduct>();

    for (const source of catalogConfig.sources) {
        console.log(`\n========== ${source.name} ==========`);

        for (const department of source.departments) {
            let imported = 0;
            let rejected = 0;
            let duplicates = 0;
            let offset = 0;

            const seenIds = new Set<string>();

            for (
                let page = 0;
                page < MAX_PAGES_PER_DEPARTMENT &&
                imported < department.limit;
                page++
            ) {
                const rawProducts = await fetchProducts(
                    source,
                    department.id,
                    offset,
                );

                if (rawProducts.length === 0) break;

                let newIds = 0;

                for (const raw of rawProducts) {
                    const result = vtexProductSchema.safeParse(raw);

                    if (!result.success) {
                        rejected++;
                        continue;
                    }

                    const externalId = result.data.productId;

                    if (seenIds.has(externalId)) {
                        duplicates++;
                        continue;
                    }

                    seenIds.add(externalId);
                    newIds++;

                    const key = `${source.name}:${externalId}`;

                    if (products.has(key)) {
                        duplicates++;
                        continue;
                    }

                    const product = normalizeProduct(
                        result.data,
                        source.name,
                    );

                    if (
                        !product ||
                        !product.skus.some(
                            (sku) => sku.stock > 0 && sku.images.length > 0,
                        )
                    ) {
                        rejected++;
                        continue;
                    }

                    products.set(key, product);
                    imported++;

                    if (imported >= department.limit) break;
                }

                console.log(
                    `${department.name}: ${imported}/${department.limit}`,
                );

                if (newIds === 0) break;
                if (rawProducts.length < catalogConfig.pageSize) break;

                offset += catalogConfig.pageSize;
            }

            console.log(
                `Completed: ${department.name} | ` +
                `Imported: ${imported} | ` +
                `Rejected: ${rejected} | ` +
                `Duplicates: ${duplicates}`,
            );

            if (imported < department.limit) {
                console.warn(
                    `Department target not reached: ${department.name}`,
                );
            }
        }
    }

    const catalog = [...products.values()];

    if (catalog.length === 0) {
        throw new Error("No valid products extracted");
    }

    const outputDirectory = new URL("./data/", import.meta.url);
    const outputFile = new URL("products.json", outputDirectory);

    await mkdir(outputDirectory, { recursive: true });

    await writeFile(
        outputFile,
        JSON.stringify(catalog, null, 2),
        "utf8",
    );

    console.log("\n========== EXTRACTION SUMMARY ==========");

    console.table(
        catalogConfig.sources.map((source) => {
            const sourceProducts = catalog.filter(
                (product) => product.source === source.name,
            );

            return {
                source: source.name,
                target: source.targetProducts,
                products: sourceProducts.length,
                skus: sourceProducts.reduce(
                    (total, product) => total + product.skus.length,
                    0,
                ),
            };
        }),
    );

    console.log("Total products:", catalog.length);
    console.log("Total SKUs:", catalog.reduce(
        (total, product) => total + product.skus.length,
        0,
    ));
}

main().catch((error: unknown) => {
    console.error("Catalog extraction failed:", error);
    process.exitCode = 1;
});
