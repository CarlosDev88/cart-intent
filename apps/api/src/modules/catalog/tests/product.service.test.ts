import { beforeEach, describe, expect, it, vi } from "vitest";

import { productService } from "../services/product.service.js";

import {
    productRepository,
    type ProductSummaryRecord,
} from "../repositories/product.repository.js";

vi.mock("../repositories/product.repository.js", () => ({
    productRepository: {
        findAll: vi.fn(),
        findById: vi.fn(),
    },
}));

// Pruebas unitarias de las reglas de negocio del catálogo.
// Validamos la selección del precio, la disponibilidad,
// el SKU predeterminado y el cálculo de la paginación,
// utilizando respuestas controladas del repositorio.

function createSku(index: number, price: number, stock: number) {
    return {
        id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
        price,
        listPrice: price,
        stock,
        images: [],
    };
}

function createProduct(
    skus: ProductSummaryRecord["skus"],
): ProductSummaryRecord {
    return {
        id: "00000000-0000-4000-8000-000000001001",
        name: "Test product",
        slug: "test-product",
        brand: null,

        category: {
            id: "00000000-0000-4000-8000-000000001002",
            name: "Test category",
            slug: "test-category",
            parentId: null,
        },

        skus,
    };
}

describe("Product Service", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("selects the cheapest available SKU", async () => {
        vi.mocked(productRepository.findAll).mockResolvedValue({
            products: [
                createProduct([
                    createSku(1, 25000, 0),
                    createSku(2, 29000, 5),
                    createSku(3, 32000, 8),
                ]),
            ],
            total: 1,
        });

        const result = await productService.getProducts(1);

        expect(result.products[0]).toMatchObject({
            price: 29000,
            available: true,
            skuCount: 3,
            defaultSkuId: null,
        });
    });

    it("marks a product as unavailable when all SKUs are out of stock", async () => {
        vi.mocked(productRepository.findAll).mockResolvedValue({
            products: [
                createProduct([
                    createSku(1, 25000, 0),
                    createSku(2, 29000, 0),
                ]),
            ],
            total: 1,
        });

        const result = await productService.getProducts(1);

        expect(result.products[0]).toMatchObject({
            price: 25000,
            available: false,
            defaultSkuId: null,
        });
    });

    it("provides a default SKU when only one available SKU exists", async () => {
        const sku = createSku(1, 15000, 10);

        vi.mocked(productRepository.findAll).mockResolvedValue({
            products: [createProduct([sku])],
            total: 1,
        });

        const result = await productService.getProducts(1);

        expect(result.products[0]).toMatchObject({
            available: true,
            skuCount: 1,
            defaultSkuId: sku.id,
        });
    });

    it("handles products without active SKUs", async () => {
        vi.mocked(productRepository.findAll).mockResolvedValue({
            products: [createProduct([])],
            total: 1,
        });

        const result = await productService.getProducts(1);

        expect(result.products[0]).toMatchObject({
            available: false,
            price: null,
            thumbnail: null,
            skuCount: 0,
            defaultSkuId: null,
        });
    });

    it("calculates the number of pages correctly", async () => {
        vi.mocked(productRepository.findAll).mockResolvedValue({
            products: [],
            total: 501,
        });

        const result = await productService.getProducts(1);

        expect(result.totalPages).toBe(26);
    });
});