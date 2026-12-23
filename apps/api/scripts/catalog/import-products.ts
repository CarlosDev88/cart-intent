import { readFile } from "node:fs/promises";
import { prisma } from "../../src/infrastructure/database/prisma.js";
import { catalogSnapshotSchema } from "./schemas/catalog-snapshot.schema.js";

function slugify(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

async function main(): Promise<void> {
    const useFallback = process.argv.includes("--fallback");

    const inputFile = new URL(
        useFallback
            ? "./fixtures/catalog-fallback.json"
            : "./data/products.json",
        import.meta.url,
    );

    const content = await readFile(inputFile, "utf8");
    const products = catalogSnapshotSchema.parse(JSON.parse(content));

    console.log("Products to import:", products.length);

    await prisma.$transaction(
        async (tx) => {
            const categoryCache = new Map<string, string>();
            const brandCache = new Map<string, string>();

            let imported = 0;

            for (const product of products) {
                // 1. Category hierarchy
                let parentId: string | null = null;
                let categorySlug = "";

                for (const categoryName of product.categoryPath) {
                    const segment = slugify(categoryName);

                    if (!segment) {
                        throw new Error(`Invalid category: ${categoryName}`);
                    }

                    categorySlug = categorySlug
                        ? `${categorySlug}--${segment}`
                        : segment;

                    const cachedId = categoryCache.get(categorySlug);

                    if (cachedId) {
                        parentId = cachedId;
                        continue;
                    }

                    const category: { id: string } =
                        await tx.category.upsert({
                            where: {
                                slug: categorySlug,
                            },
                            update: {
                                name: categoryName,
                                parentId,
                                isActive: true,
                            },
                            create: {
                                name: categoryName,
                                slug: categorySlug,
                                parentId,
                                isActive: true,
                            },
                            select: {
                                id: true,
                            },
                        });

                    categoryCache.set(categorySlug, category.id);
                    parentId = category.id;
                }

                if (!parentId) {
                    throw new Error(
                        `Product without category: ${product.name}`,
                    );
                }

                // 2. Brand
                let brandId: string | null = null;

                if (product.brand) {
                    const brandSlug = slugify(product.brand);

                    if (brandSlug) {
                        brandId = brandCache.get(brandSlug) ?? null;

                        if (!brandId) {
                            const brand = await tx.brand.upsert({
                                where: {
                                    slug: brandSlug,
                                },
                                update: {
                                    name: product.brand,
                                },
                                create: {
                                    name: product.brand,
                                    slug: brandSlug,
                                },
                            });

                            brandId = brand.id;
                            brandCache.set(brandSlug, brand.id);
                        }
                    }
                }

                // 3. Product
                const productData = {
                    name: product.name,
                    slug: product.slug,
                    description: product.description,
                    reference: product.reference,
                    brandId,
                    categoryId: parentId,
                    specifications: product.specifications,
                    isActive: product.isActive,
                };

                const savedProduct = await tx.product.upsert({
                    where: {
                        source_externalId: {
                            source: product.source,
                            externalId: product.externalId,
                        },
                    },
                    update: productData,
                    create: {
                        ...productData,
                        source: product.source,
                        externalId: product.externalId,
                    },
                });

                // 4. SKUs
                for (const sku of product.skus) {
                    const skuData = {
                        name: sku.name,
                        ean: sku.ean,
                        reference: sku.reference,
                        price: sku.price,
                        listPrice: sku.listPrice,
                        stock: sku.stock,
                        images: sku.images,
                        attributes: sku.attributes,
                        isActive: sku.isActive,
                    };

                    await tx.sKU.upsert({
                        where: {
                            productId_externalId: {
                                productId: savedProduct.id,
                                externalId: sku.externalId,
                            },
                        },
                        update: skuData,
                        create: {
                            ...skuData,
                            productId: savedProduct.id,
                            externalId: sku.externalId,
                        },
                    });
                }

                imported++;

                if (imported % 25 === 0 || imported === products.length) {
                    console.log(`Processed: ${imported}/${products.length}`);
                }
            }
        },
        {
            maxWait: 10000,
            timeout: 120000,
        },
    );

    console.log("\n========== DATABASE SUMMARY ==========");

    console.table({
        categories: await prisma.category.count(),
        brands: await prisma.brand.count(),
        products: await prisma.product.count(),
        skus: await prisma.sKU.count(),
    });

    console.log("Catalog imported successfully");
}

main()
    .catch((error: unknown) => {
        console.error("Catalog import failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
