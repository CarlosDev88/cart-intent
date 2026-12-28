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
    ProductSort,
} from "@cart-intent/shared";

import {
    productRepository,
    type ProductSummaryRecord,
} from "../repositories/product.repository.js";

import { filterService } from
    "../../filters/services/filter.service.js";

import { selectProductSku } from "./product-sku.service.js";
import { productSortService } from "./product-sort.service.js";

// Transforma un producto de la base de datos al esquema
// compartido entre backend y frontend.
//
// Utilizamos el servicio de selección de SKU para garantizar
// que el precio mostrado coincida con el utilizado al ordenar.

export function toProductSummary(
    product: ProductSummaryRecord,
    matchedSkuIds?: string[],
): ProductSummary {
    const availableSkus = product.skus.filter(
        (sku) => sku.stock > 0,
    );

    const selectedSku = selectProductSku(
        product.skus,
        matchedSkuIds,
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

// Recupera los productos correspondientes a los identificadores
// recibidos y conserva su orden.
//
// Esta función se reutiliza tanto en el catálogo como
// en el buscador para evitar duplicar la lógica.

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

    // Flujo del listado de productos:
    //
    // 1. Aplicar los filtros seleccionados.
    // 2. Ordenar todos los productos resultantes.
    // 3. Aplicar la paginación.
    // 4. Recuperar la información comercial de las tarjetas.
    // 5. Validar y devolver la respuesta al frontend.

    async getProducts(
        page: number,
        query: FilterQuery = {},
        sort: ProductSort = "default",
    ): Promise<ProductListResponse> {

        const result = await filterService.resolve(query);

        const sortedIds = await productSortService.sort(
            result.productIds,
            sort,
            result.matchedSkuIds,
        );

        const from = (page - 1) * PRODUCT_PAGE_SIZE;

        const ids = sortedIds.slice(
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

    // Recupera toda la información necesaria para la PDP
    // mediante el identificador del producto.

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