import {
    catalogAttributesSchema,
    filterResponseSchema,
    type Filter,
    type FilterQuery,
    type FilterOption,
} from "@cart-intent/shared";

import {
    filterRepository,
    type FilterProductRecord,
    type FilterCategoryRecord,
} from "../repositories/filter.repository.js";

type FilterKey =
    | "dept"
    | "category"
    | "brand"
    | "price"
    | "color"
    | "sizeAttr";

type CheckboxKey = "brand" | "color" | "sizeAttr";
type CategoryKey = "dept" | "category";

type CategoryOption = Extract<
    Filter,
    { type: "category" }
>["values"][number];

interface SearchableSku {
    id: string;
    price: number;
    attributes: Record<string, string[]>;
}

interface SearchableProduct {
    id: string;
    brand: FilterProductRecord["brand"];
    categories: FilterCategoryRecord[];
    skus: SearchableSku[];
}

interface ProductMatch {
    product: SearchableProduct;
    skus: SearchableSku[];
}

// Recuperamos la jerarquía completa de categorías de un
// producto, desde el departamento hasta la categoría final.

function getCategoryPath(
    categoryId: string,
    categories: Map<string, FilterCategoryRecord>,
): FilterCategoryRecord[] {
    const path: FilterCategoryRecord[] = [];
    const visited = new Set<string>();

    let current = categories.get(categoryId);

    while (current && !visited.has(current.id)) {
        path.push(current);
        visited.add(current.id);

        current = current.parentId
            ? categories.get(current.parentId)
            : undefined;
    }

    return path.reverse();
}

// Preparamos los datos del catálogo para aplicar las
// reglas de filtrado sin depender de Prisma.

function prepareProduct(
    product: FilterProductRecord,
    categories: Map<string, FilterCategoryRecord>,
): SearchableProduct {
    return {
        id: product.id,
        brand: product.brand,
        categories: getCategoryPath(
            product.categoryId,
            categories,
        ),
        skus: product.skus.map((sku) => {
            const attributes = catalogAttributesSchema
                .safeParse(sku.attributes);

            return {
                id: sku.id,
                price: sku.price,
                attributes: attributes.success
                    ? attributes.data
                    : {},
            };
        }),
    };
}

// OR entre los valores seleccionados de un mismo filtro.

function matchesValues(
    selected: string[] | undefined,
    available: string[],
): boolean {
    if (!selected?.length) {
        return true;
    }

    return selected.some(
        (value) => available.includes(value),
    );
}

// Verificamos que color, talla y precio correspondan
// a la misma variante del producto.

function matchesSku(
    sku: SearchableSku,
    query: FilterQuery,
    omitted?: FilterKey,
): boolean {
    if (
        omitted !== "color" &&
        !matchesValues(
            query.color,
            sku.attributes.color ?? [],
        )
    ) {
        return false;
    }

    if (
        omitted !== "sizeAttr" &&
        !matchesValues(
            query.sizeAttr,
            sku.attributes.size ?? [],
        )
    ) {
        return false;
    }

    if (omitted !== "price") {
        if (
            query.min !== undefined &&
            sku.price < query.min
        ) {
            return false;
        }

        if (
            query.max !== undefined &&
            sku.price > query.max
        ) {
            return false;
        }
    }

    return true;
}

// Determinamos si el usuario está filtrando por datos
// pertenecientes a los SKU.

function hasSkuFilters(
    query: FilterQuery,
    omitted?: FilterKey,
): boolean {
    return (
        (
            omitted !== "color" &&
            Boolean(query.color?.length)
        ) ||
        (
            omitted !== "sizeAttr" &&
            Boolean(query.sizeAttr?.length)
        ) ||
        (
            omitted !== "price" &&
            (
                query.min !== undefined ||
                query.max !== undefined
            )
        )
    );
}

// Aplicamos AND entre filtros diferentes. Podemos omitir
// un filtro para calcular sus alternativas disponibles.

function matchProducts(
    products: SearchableProduct[],
    query: FilterQuery,
    omitted?: FilterKey,
): ProductMatch[] {
    const matches: ProductMatch[] = [];

    for (const product of products) {
        const department = product.categories[0];

        if (
            omitted !== "dept" &&
            query.dept &&
            department?.slug !== query.dept
        ) {
            continue;
        }

        if (
            omitted !== "category" &&
            !matchesValues(
                query.category,
                product.categories.map(
                    (category) => category.slug,
                ),
            )
        ) {
            continue;
        }

        if (
            omitted !== "brand" &&
            !matchesValues(
                query.brand,
                product.brand
                    ? [product.brand.slug]
                    : [],
            )
        ) {
            continue;
        }

        const skus = product.skus.filter(
            (sku) => matchesSku(sku, query, omitted),
        );

        if (
            hasSkuFilters(query, omitted) &&
            skus.length === 0
        ) {
            continue;
        }

        matches.push({ product, skus });
    }

    return matches;
}

// Contamos productos únicos, no variantes. Un producto
// con cinco SKU rojos cuenta como un solo producto rojo.

function buildCheckboxOptions(
    key: CheckboxKey,
    matches: ProductMatch[],
    selected: string[],
): FilterOption[] {
    const options = new Map<string, FilterOption>();

    for (const match of matches) {
        const values = new Map<string, string>();

        if (key === "brand") {
            const brand = match.product.brand;

            if (brand) {
                values.set(brand.slug, brand.name);
            }
        } else {
            const attribute = key === "sizeAttr"
                ? "size"
                : "color";

            for (const sku of match.skus) {
                for (const value of
                    sku.attributes[attribute] ?? []) {
                    values.set(value, value);
                }
            }
        }

        for (const [value, label] of values) {
            const existing = options.get(value);

            if (existing) {
                existing.quantity += 1;
            } else {
                options.set(value, {
                    value,
                    label,
                    quantity: 1,
                    selected: selected.includes(value),
                });
            }
        }
    }

    // Conservamos valores seleccionados aunque tengan
    // cero resultados, para permitir quitarlos.

    for (const value of selected) {
        if (!options.has(value)) {
            options.set(value, {
                value,
                label: value,
                quantity: 0,
                selected: true,
            });
        }
    }

    return [...options.values()].sort(
        (a, b) => a.label.localeCompare(b.label, "es"),
    );
}

function buildCategoryOptions(
    key: CategoryKey,
    matches: ProductMatch[],
    selected: string[],
): CategoryOption[] {
    const options = new Map<string, CategoryOption>();

    for (const { product } of matches) {
        for (const [depth, category] of
            product.categories.entries()) {
            if (key === "dept" && depth !== 0) {
                continue;
            }

            if (key === "category" && depth === 0) {
                continue;
            }

            const existing = options.get(category.slug);

            if (existing) {
                existing.quantity += 1;
            } else {
                options.set(category.slug, {
                    value: category.slug,
                    label: category.name,
                    quantity: 1,
                    selected: selected.includes(category.slug),
                    parentValue: product
                        .categories[depth - 1]?.slug ?? null,
                    depth,
                });
            }
        }
    }

    for (const value of selected) {
        if (!options.has(value)) {
            options.set(value, {
                value,
                label: value,
                quantity: 0,
                selected: true,
                parentValue: null,
                depth: 0,
            });
        }
    }

    return [...options.values()].sort(
        (a, b) =>
            a.depth - b.depth ||
            a.label.localeCompare(b.label, "es"),
    );
}

function buildPriceRange(
    matches: ProductMatch[],
): { min: number; max: number } | null {
    const prices = matches.flatMap(
        ({ skus }) => skus.map((sku) => sku.price),
    );

    if (!prices.length) {
        return null;
    }

    return {
        min: Math.min(...prices),
        max: Math.max(...prices),
    };
}

// Servicio reutilizable por catálogo y búsqueda.
// Calculamos los filtros antes de paginar y preservamos
// el orden de relevancia cuando recibimos candidatos
// provenientes del buscador.

export const filterService = {
    async resolve(
        query: FilterQuery,
        candidateIds?: string[],
    ) {
        const [records, categories, definitions] =
            await Promise.all([
                filterRepository.findProducts(candidateIds),
                filterRepository.findCategories(),
                filterRepository.findDefinitions(),
            ]);

        const categoryMap = new Map(
            categories.map((category) => [
                category.id,
                category,
            ]),
        );

        const products = records.map(
            (product) => prepareProduct(
                product,
                categoryMap,
            ),
        );

        const matches = matchProducts(products, query);

        const matchedIds = new Set(
            matches.map(({ product }) => product.id),
        );

        const productIds =
            candidateIds === undefined
                ? [...matchedIds]
                : [...new Set(candidateIds)].filter(
                    (id) => matchedIds.has(id),
                );

        const filters: Filter[] = [];

        for (const definition of definitions) {
            const { key, label } = definition;

            switch (key) {
                case "dept":
                case "category": {
                    const selected = key === "dept"
                        ? query.dept ? [query.dept] : []
                        : query.category ?? [];

                    const values = buildCategoryOptions(
                        key,
                        matchProducts(products, query, key),
                        selected,
                    );

                    if (values.length) {
                        filters.push({
                            key,
                            label,
                            type: "category",
                            values,
                        });
                    }

                    break;
                }

                case "brand":
                case "color":
                case "sizeAttr": {
                    const values = buildCheckboxOptions(
                        key,
                        matchProducts(products, query, key),
                        query[key] ?? [],
                    );

                    if (values.length) {
                        filters.push({
                            key,
                            label,
                            type: "checkbox",
                            values,
                        });
                    }

                    break;
                }

                case "price": {
                    const range = buildPriceRange(
                        matchProducts(products, query, "price"),
                    );

                    if (
                        range ||
                        query.min !== undefined ||
                        query.max !== undefined
                    ) {
                        filters.push({
                            key: "price",
                            label,
                            type: "range",
                            range,
                        });
                    }

                    break;
                }
            }
        }

        return {
            productIds,
            total: productIds.length,
            filters: filterResponseSchema.parse(filters),
            matchedSkuIds: new Map(
                matches.map(({ product, skus }) => [
                    product.id,
                    skus.map((sku) => sku.id),
                ]),
            ),
        };
    },
};