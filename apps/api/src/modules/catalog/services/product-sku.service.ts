interface SelectableSku {
    id: string;
    stock: number;
}

// Selecciona el SKU que representa comercialmente al producto.
//
// Los SKU llegan ordenados desde el repositorio por precio
// ascendente y, en caso de empate, por identificador.
//
// Si existen filtros de variantes, se priorizan los SKU
// disponibles que cumplen con dichos filtros.

export function selectProductSku<T extends SelectableSku>(
    skus: readonly T[],
    matchedSkuIds?: readonly string[],
): T | undefined {
    const availableSkus = skus.filter(
        (sku) => sku.stock > 0,
    );

    const eligibleSkus = matchedSkuIds === undefined
        ? availableSkus
        : availableSkus.filter(
            (sku) => matchedSkuIds.includes(sku.id),
        );

    return eligibleSkus[0] ??
        (
            matchedSkuIds?.length
                ? undefined
                : skus[0]
        );
}