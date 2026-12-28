import {
    catalogImageSchema,
    catalogAttributesSchema,
    productDetailSchema,
    productListResponseSchema,
    PRODUCT_PAGE_SIZE,
} from "@cart-intent/shared";

import type {
    ProductSummary,
    ProductDetail,
    ProductListResponse,
    FilterQuery,
} from "@cart-intent/shared";

import {
    productRepository,
    type ProductSummaryRecord,
} from "../repositories/product.repository.js";

import { filterService } from
    "../../filters/services/filter.service.js";

// Recibe un producto de la base de datos y lo transforma
// en el esquema que está compartido entre backend y frontend.
// Devuelve al front únicamente los campos necesarios para pintar la tarjeta.
//
// Si el usuario seleccionó filtros de SKU, se toma una variante
// que cumpla esos filtros para mostrar su precio e imagen.

export function toProductSummary(
    product: ProductSummaryRecord,
    matchedSkuIds?: string[],
): ProductSummary {
    const availableSkus = product.skus.filter(
        (sku) => sku.stock > 0,
    );

    const eligibleSkus = matchedSkuIds === undefined
        ? availableSkus
        : availableSkus.filter(
            (sku) => matchedSkuIds.includes(sku.id),
        );

    const selectedSku =
        eligibleSkus[0] ??
        (
            matchedSkuIds?.length
                ? undefined
                : product.skus[0]
        );

    const images = catalogImageSchema.array().parse(
        selectedSku?.images ?? [],
    );

    return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        brand: product.brand,
        category: product.category,

        thumbnail: images[0] ?? null,

        price: selectedSku?.price ?? null,
        listPrice: selectedSku?.listPrice ?? null,

        available: availableSkus.length > 0,
        skuCount: product.skus.length,

        defaultSkuId:
            product.skus.length === 1 &&
                availableSkus.length === 1
                ? availableSkus[0]?.id ?? null
                : null,
    };
}

// Recibe los identificadores de los productos que queremos
// devolver al front, consulta el repositorio y conserva
// el orden en el que fueron recibidos.
//
// Esta función se reutiliza tanto en el catálogo como
// en el buscador para no duplicar la lógica.

export async function loadProductSummaries(
    ids: string[],
    matchedSkuIds?: ReadonlyMap<string, string[]>,
): Promise<ProductSummary[]> {
    if (!ids.length) {
        return [];
    }

    const records = await productRepository.findByIds(ids);

    const productsById = new Map(
        records.map((product) => [product.id, product]),
    );

    return ids.flatMap((id) => {
        const product = productsById.get(id);

        return product
            ? [
                toProductSummary(
                    product,
                    matchedSkuIds?.get(id),
                ),
            ]
            : [];
    });
}

export const productService = {
    // Llama al servicio de filtros para obtener los productos
    // que cumplen con las condiciones seleccionadas.
    //
    // Una vez aplicados los filtros, se obtienen los 20 productos
    // correspondientes a la página solicitada y se devuelven
    // junto con las opciones de filtros disponibles.

    async getProducts(
        page: number,
        query: FilterQuery = {},
    ): Promise<ProductListResponse> {
        const result = await filterService.resolve(query);

        const from = (page - 1) * PRODUCT_PAGE_SIZE;

        const ids = result.productIds.slice(
            from,
            from + PRODUCT_PAGE_SIZE,
        );

        const products = await loadProductSummaries(
            ids,
            result.matchedSkuIds,
        );

        return productListResponseSchema.parse({
            products,
            filters: result.filters,
            total: result.total,
            page,
            pageSize: PRODUCT_PAGE_SIZE,
            totalPages: Math.ceil(
                result.total / PRODUCT_PAGE_SIZE,
            ),
        });
    },

    // Llama al repositorio pasándole un UUID de producto
    // para recuperar toda la información necesaria para la PDP.

    async getProductById(
        id: string,
    ): Promise<ProductDetail | null> {
        const product = await productRepository.findById(id);

        if (!product) return null;

        return productDetailSchema.parse({
            ...toProductSummary(product),

            description: product.description,
            reference: product.reference,

            specifications: catalogAttributesSchema.parse(
                product.specifications,
            ),

            skus: product.skus.map((sku) => ({
                id: sku.id,
                name: sku.name,
                ean: sku.ean,
                reference: sku.reference,
                price: sku.price,
                listPrice: sku.listPrice,
                stock: sku.stock,

                images: catalogImageSchema.array().parse(
                    sku.images,
                ),
                attributes: catalogAttributesSchema.parse(
                    sku.attributes,
                ),
            })),
        });
    },
};