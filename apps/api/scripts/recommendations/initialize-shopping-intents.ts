import { prisma } from "../../src/infrastructure/database/prisma.js";

import {
    SHOPPING_INTENTS,
    type IntentProductSelector,
} from "./shopping-intents.config.js";

interface CatalogProduct {
    id: string;
    name: string;
    category: {
        name: string;
    };
}

// Normaliza los textos para comparar nombres
// independientemente de mayúsculas y acentos.

function normalize(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
}

// Comprueba si un producto cumple las condiciones
// definidas en el selector.
//
// OR entre los nombres de una misma condición.
// AND cuando se combina categoría y nombre.

function matchesSelector(
    product: CatalogProduct,
    selector: IntentProductSelector,
): boolean {

    const name = normalize(product.name);
    const category = normalize(product.category.name);

    const matchesCategory =
        !selector.categoryNames?.length ||
        selector.categoryNames.some(
            (value) => normalize(value) === category,
        );

    const matchesName =
        !selector.nameIncludes?.length ||
        selector.nameIncludes.some(
            (value) => name.includes(normalize(value)),
        );

    return matchesCategory && matchesName;
}

// Recupera los productos que coinciden con los selectores.
// Si un producto coincide varias veces, conserva el mayor
// peso para evitar duplicar relaciones.

function resolveProducts(
    products: CatalogProduct[],
    selectors: IntentProductSelector[],
): Map<string, number> {

    const matches = new Map<string, number>();

    for (const selector of selectors) {

        if (
            !selector.categoryNames?.length &&
            !selector.nameIncludes?.length
        ) {
            throw new Error(
                "Intent selector must contain a condition",
            );
        }

        if (
            !Number.isFinite(selector.weight) ||
            selector.weight <= 0 ||
            selector.weight > 1
        ) {
            throw new Error(
                "Intent selector weight must be between 0 and 1",
            );
        }

        for (const product of products) {
            if (!matchesSelector(product, selector)) {
                continue;
            }

            const previousWeight =
                matches.get(product.id) ?? 0;

            matches.set(
                product.id,
                Math.max(previousWeight, selector.weight),
            );
        }
    }

    return matches;
}

// Inicializa las intenciones y sus relaciones
// utilizando los productos existentes en el catálogo.

async function main(): Promise<void> {

    const keys = new Set(
        SHOPPING_INTENTS.map((intent) => intent.key),
    );

    if (keys.size !== SHOPPING_INTENTS.length) {
        throw new Error(
            "Duplicate shopping intent keys",
        );
    }

    const products = await prisma.product.findMany({
        where: {
            isActive: true,
        },

        select: {
            id: true,
            name: true,

            category: {
                select: {
                    name: true,
                },
            },
        },
    });

    if (products.length === 0) {
        throw new Error(
            "The catalog must be initialized first",
        );
    }

    const report = [];

    const relatedProductIds = new Set<string>();

    let totalRelations = 0;
    let activeIntents = 0;

    for (const definition of SHOPPING_INTENTS) {

        const anchors = resolveProducts(
            products,
            definition.anchors,
        );

        const complements = resolveProducts(
            products,
            definition.complements,
        );

        // Una intención necesita al menos una señal fuerte
        // y un complemento distinto para poder utilizarse.

        const strongAnchors = [...anchors.entries()]
            .filter(([, weight]) => weight === 1);

        const isActive = strongAnchors.some(
            ([anchorId]) =>
                [...complements.keys()].some(
                    (complementId) => complementId !== anchorId,
                ),
        );

        if (isActive) {
            activeIntents++;
        }

        // Actualizamos cada intención y sus relaciones
        // dentro de una transacción.
        //
        // Ejecutar nuevamente el script no duplica registros.

        await prisma.$transaction(async (tx) => {

            const shoppingIntent =
                await tx.shoppingIntent.upsert({
                    where: {
                        key: definition.key,
                    },

                    create: {
                        key: definition.key,
                        name: definition.name,
                        description: definition.description,
                        isActive,
                    },

                    update: {
                        name: definition.name,
                        description: definition.description,
                        isActive,
                    },
                });

            await tx.intentProduct.deleteMany({
                where: {
                    intentId: shoppingIntent.id,
                },
            });

            const relations = [
                ...[...anchors.entries()].map(
                    ([productId, weight]) => ({
                        intentId: shoppingIntent.id,
                        productId,
                        weight,
                        role: "ANCHOR" as const,
                    }),
                ),

                ...[...complements.entries()].map(
                    ([productId, weight]) => ({
                        intentId: shoppingIntent.id,
                        productId,
                        weight,
                        role: "COMPLEMENT" as const,
                    }),
                ),
            ];

            if (relations.length > 0) {
                await tx.intentProduct.createMany({
                    data: relations,
                });
            }
        });

        for (const productId of anchors.keys()) {
            relatedProductIds.add(productId);
        }

        for (const productId of complements.keys()) {
            relatedProductIds.add(productId);
        }

        totalRelations += anchors.size + complements.size;

        report.push({
            intent: definition.key,
            anchors: anchors.size,
            strongAnchors: strongAnchors.length,
            complements: complements.size,
            active: isActive,
        });
    }

    console.table(report);

    console.table({
        catalogProducts: products.length,
        intents: SHOPPING_INTENTS.length,
        activeIntents,
        relations: totalRelations,
        relatedProducts: relatedProductIds.size,

        coverage: `${(
            relatedProductIds.size /
            products.length *
            100
        ).toFixed(2)
            }%`,
    });

    console.log("Shopping intents initialized successfully");
}

main()
    .catch((error: unknown) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });