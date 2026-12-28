import { beforeEach, describe, expect, it, vi } from "vitest";

import { productService } from "../services/product.service.js";

import {
    productRepository,
    type ProductSummaryRecord,
} from "../repositories/product.repository.js";

import { filterService } from
    "../../filters/services/filter.service.js";

vi.mock("../repositories/product.repository.js", () => ({
    productRepository: {
        findByIds: vi.fn(),
        findById: vi.fn(),
    },
}));

vi.mock("../../filters/services/filter.service.js", () => ({
    filterService: {
        resolve: vi.fn(),
    },
}));

// Pruebas unitarias de las reglas de negocio del catálogo.
// Validamos la selección del precio, la disponibilidad,
// el SKU predeterminado y el cálculo de la paginación,
// utilizando respuestas controladas del repositorio.
//
// Simulamos también el servicio de filtros para mantener
// estas pruebas independientes de la base de datos.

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
    index = 1001,
): ProductSummaryRecord {
    return {
        id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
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

// Preparamos las respuestas simuladas de los filtros
// y del repositorio según los productos de cada caso.

function mockCatalog(products: ProductSummaryRecord[]) {
    vi.mocked(filterService.resolve).mockResolvedValue({
        productIds: products.map((product) => product.id),
        total: products.length,
        filters: [],
        matchedSkuIds: new Map(
            products.map((product) => [
                product.id,
                product.skus
                    .filter((sku) => sku.stock > 0)
                    .map((sku) => sku.id),
            ]),
        ),
    });

    vi.mocked(productRepository.findByIds)
        .mockResolvedValue(products.slice(0, 20));
}

describe("Product Service", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("selects the cheapest available SKU", async () => {
        mockCatalog([
            createProduct([
                createSku(1, 25000, 0),
                createSku(2, 29000, 5),
                createSku(3, 32000, 8),
            ]),
        ]);

        const result = await productService.getProducts(1);

        expect(result.products[0]).toMatchObject({
            price: 29000,
            available: true,
            skuCount: 3,
            defaultSkuId: null,
        });
    });

    it("marks a product as unavailable when all SKUs are out of stock", async () => {
        mockCatalog([
            createProduct([
                createSku(1, 25000, 0),
                createSku(2, 29000, 0),
            ]),
        ]);

        const result = await productService.getProducts(1);

        expect(result.products[0]).toMatchObject({
            price: 25000,
            available: false,
            defaultSkuId: null,
        });
    });

    it("provides a default SKU when only one available SKU exists", async () => {
        const sku = createSku(1, 15000, 10);

        mockCatalog([
            createProduct([sku]),
        ]);

        const result = await productService.getProducts(1);

        expect(result.products[0]).toMatchObject({
            available: true,
            skuCount: 1,
            defaultSkuId: sku.id,
        });
    });

    it("handles products without active SKUs", async () => {
        mockCatalog([
            createProduct([]),
        ]);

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
        const products = Array.from(
            { length: 501 },
            (_, index) => createProduct([], 3000 + index),
        );

        mockCatalog(products);

        const result = await productService.getProducts(1);

        expect(result.total).toBe(501);
        expect(result.totalPages).toBe(26);
        expect(result.products).toHaveLength(20);
    });

    // Verificamos que al seleccionar un filtro se muestre
    // el precio del SKU que cumple las condiciones, aunque
    // exista otra variante más económica.

    it("selects the price of the SKU matching the filters", async () => {
        const cheapestSku = createSku(1, 25000, 10);
        const matchingSku = createSku(2, 32000, 5);

        const product = createProduct([
            cheapestSku,
            matchingSku,
        ]);

        mockCatalog([product]);

        vi.mocked(filterService.resolve).mockResolvedValue({
            productIds: [product.id],
            total: 1,
            filters: [],
            matchedSkuIds: new Map([
                [product.id, [matchingSku.id]],
            ]),
        });

        const query = {
            color: ["#FF0000"],
        };

        const result = await productService.getProducts(
            1,
            query,
        );

        expect(result.products[0]).toMatchObject({
            price: 32000,
            available: true,
            skuCount: 2,
            defaultSkuId: null,
        });

        expect(filterService.resolve)
            .toHaveBeenCalledWith(query);
    });
});