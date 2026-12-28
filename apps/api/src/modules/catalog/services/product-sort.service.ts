import type { ProductSort } from "@cart-intent/shared";

import {
    productRepository,
    type ProductSortRecord,
} from "../repositories/product.repository.js";

import { selectProductSku } from "./product-sku.service.js";

// Comparador de nombres que respeta las reglas del español
// y permite ordenar correctamente textos con números.

const nameCollator = new Intl.Collator("es", {
    sensitivity: "base",
    numeric: true,
});

// Compara valores que pueden ser nulos.
//
// Los valores nulos siempre quedan al final,
// independientemente de la dirección del ordenamiento.

function compareNullable<T>(
    first: T | null,
    second: T | null,
    compare: (first: T, second: T) => number,
): number {
    if (first === null && second === null) return 0;
    if (first === null) return 1;
    if (second === null) return -1;

    return compare(first, second);
}

// Ordena los identificadores utilizando los datos comerciales
// de los productos.
//
// Esta función no consulta la base de datos, lo que permite
// probar la lógica de ordenamiento de forma independiente.

export function sortProductIds(
    ids: string[],
    records: ProductSortRecord[],
    sort: ProductSort,
    matchedSkuIds?: ReadonlyMap<string, string[]>,
): string[] {
    if (sort === "default") {
        return [...ids];
    }

    const recordsById = new Map(
        records.map((record) => [record.id, record]),
    );

    // Calculamos el precio comercial una sola vez por producto,
    // utilizando la misma selección de SKU que usará el catálogo.

    const products = ids.map((id) => {
        const record = recordsById.get(id);

        const sku = record
            ? selectProductSku(
                record.skus,
                matchedSkuIds?.get(id),
            )
            : undefined;

        return {
            id,
            name: record?.name ?? null,
            price: sku?.price ?? null,
        };
    });

    products.sort((first, second) => {
        let comparison = 0;

        switch (sort) {
            case "price-asc":
                comparison = compareNullable(
                    first.price,
                    second.price,
                    (a, b) => a - b,
                );
                break;

            case "price-desc":
                comparison = compareNullable(
                    first.price,
                    second.price,
                    (a, b) => b - a,
                );
                break;

            case "name-asc":
                comparison = compareNullable(
                    first.name,
                    second.name,
                    (a, b) => nameCollator.compare(a, b),
                );
                break;

            case "name-desc":
                comparison = compareNullable(
                    first.name,
                    second.name,
                    (a, b) => nameCollator.compare(b, a),
                );
                break;
        }

        // Resolvemos los empates mediante el identificador
        // para mantener un orden determinista entre páginas.

        return comparison ||
            first.id.localeCompare(second.id);
    });

    return products.map((product) => product.id);
}

export const productSortService = {

    // Ordena todos los productos filtrados antes de paginar.
    //
    // Cuando se solicita el orden predeterminado, conservamos
    // el orden original sin realizar consultas adicionales.

    async sort(
        ids: string[],
        sort: ProductSort = "default",
        matchedSkuIds?: ReadonlyMap<string, string[]>,
    ): Promise<string[]> {
        if (sort === "default" || ids.length < 2) {
            return [...ids];
        }

        const records = await productRepository.findSortValues(
            ids,
        );

        return sortProductIds(
            ids,
            records,
            sort,
            matchedSkuIds,
        );
    },
};