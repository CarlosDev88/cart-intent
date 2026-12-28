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
} from "@cart-intent/shared";

import {
    productRepository,
    type ProductSummaryRecord,
} from "../repositories/product.repository.js";

// Recibe un producto de la base de datos y lo transforma
// en el esquema esta compartido entre backend y frontend
// devuelve al front únicamente los campos necesarios para pintar la tarjeta.

export function toProductSummary(
    product: ProductSummaryRecord,
): ProductSummary {
    const availableSkus = product.skus.filter(
        (sku) => sku.stock > 0,
    );

    const selectedSku = availableSkus[0] ?? product.skus[0];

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
            product.skus.length === 1 && availableSkus.length === 1
                ? availableSkus[0]!.id
                : null,
    };
}

// llama el repositorio getProducts para obtener los 20 productos 
export const productService = {
    async getProducts(page: number): Promise<ProductListResponse> {
        const { products, total } =
            await productRepository.findAll(page);

        return productListResponseSchema.parse({
            products: products.map(toProductSummary),
            total,
            page,
            pageSize: PRODUCT_PAGE_SIZE,
            totalPages: Math.ceil(total / PRODUCT_PAGE_SIZE),
        });
    },

    // llama al repositorio pasandole un UUID de prodcuto 
    async getProductById(id: string): Promise<ProductDetail | null> {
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

                images: catalogImageSchema.array().parse(sku.images),
                attributes: catalogAttributesSchema.parse(sku.attributes),
            })),
        });
    },
};