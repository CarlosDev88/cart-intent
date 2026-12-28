import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

import {
    productListResponseSchema,
    productDetailSchema,
} from "@cart-intent/shared";

import { app } from "../../../app.js";

import {
    productRepository,
    type ProductDetailRecord,
} from "../repositories/product.repository.js";

// Pruebas de integración de los endpoints del catálogo.
// Validamos el listado, la paginación, la consulta por UUID
// y el manejo de errores HTTP 400, 404 y 500.
// Utilizamos Supertest para simular peticiones HTTP y mocks
// del repositorio para controlar las respuestas sin depender
// de la base de datos real.

// Simulamos el repositorio para controlar las respuestas
// sin depender del contenido real de PostgreSQL.
vi.mock("../repositories/product.repository.js", () => ({
    productRepository: {
        findAll: vi.fn(),
        findById: vi.fn(),
    },
}));

function uuid(value: number): string {
    return `00000000-0000-4000-8000-${String(value).padStart(12, "0")}`;
}

function createProduct(index: number): ProductDetailRecord {
    return {
        id: uuid(index),
        name: `Product ${index}`,
        slug: `product-${index}`,

        description: "Test product",
        reference: null,
        specifications: {},

        brand: {
            id: uuid(1000),
            name: "Test Brand",
            slug: "test-brand",
        },

        category: {
            id: uuid(1001),
            name: "Test Category",
            slug: "test-category",
            parentId: null,
        },

        skus: [
            {
                id: uuid(2000 + index),
                name: `SKU ${index}`,
                ean: null,
                reference: null,
                price: 20000,
                listPrice: 25000,
                stock: 10,
                images: [
                    {
                        url: "https://example.com/product.jpg",
                        alt: "Test product",
                    },
                ],
                attributes: {},
            },
        ],
    };
}

describe("Product API", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe("GET /api/products", () => {
        it("returns the first 20 products by default", async () => {
            vi.mocked(productRepository.findAll).mockResolvedValue({
                products: Array.from(
                    { length: 20 },
                    (_, index) => createProduct(index + 1),
                ),
                total: 500,
            });

            const response = await request(app)
                .get("/api/products")
                .expect(200);

            const data = productListResponseSchema.parse(response.body);

            expect(data.products).toHaveLength(20);
            expect(data.page).toBe(1);
            expect(data.pageSize).toBe(20);
            expect(data.total).toBe(500);
            expect(data.totalPages).toBe(25);

            expect(productRepository.findAll).toHaveBeenCalledWith(1);
        });

        it("returns the requested page", async () => {
            vi.mocked(productRepository.findAll).mockResolvedValue({
                products: Array.from(
                    { length: 20 },
                    (_, index) => createProduct(index + 21),
                ),
                total: 500,
            });

            const response = await request(app)
                .get("/api/products?page=2")
                .expect(200);

            expect(response.body.page).toBe(2);
            expect(response.body.products).toHaveLength(20);

            expect(productRepository.findAll).toHaveBeenCalledWith(2);
        });

        it("returns an empty list outside the available pages", async () => {
            vi.mocked(productRepository.findAll).mockResolvedValue({
                products: [],
                total: 500,
            });

            const response = await request(app)
                .get("/api/products?page=26")
                .expect(200);

            expect(response.body.products).toEqual([]);
            expect(response.body.totalPages).toBe(25);
        });

        it.each(["0", "-1", "1.5", "abc", "100001", ""])(
            "rejects invalid page: %s",
            async (page) => {
                const response = await request(app)
                    .get(`/api/products?page=${page}`)
                    .expect(400);

                expect(response.body.error.code).toBe("INVALID_PAGE");

                expect(productRepository.findAll).not.toHaveBeenCalled();
            },
        );

        it("rejects repeated page parameters", async () => {
            await request(app)
                .get("/api/products?page=1&page=2")
                .expect(400);

            expect(productRepository.findAll).not.toHaveBeenCalled();
        });
    });

    describe("GET /api/products/:id", () => {
        it("returns the product detail and its SKUs", async () => {
            const product = createProduct(1);

            vi.mocked(productRepository.findById)
                .mockResolvedValue(product);

            const response = await request(app)
                .get(`/api/products/${product.id}`)
                .expect(200);

            const data = productDetailSchema.parse(response.body);

            expect(data.id).toBe(product.id);
            expect(data.skus).toHaveLength(1);
            expect(data.available).toBe(true);
            expect(data.defaultSkuId).toBe(product.skus[0]!.id);
            expect(data.price).toBe(20000);
        });

        it("rejects an invalid UUID", async () => {
            const response = await request(app)
                .get("/api/products/123")
                .expect(400);

            expect(response.body.error.code)
                .toBe("INVALID_PRODUCT_ID");

            expect(productRepository.findById).not.toHaveBeenCalled();
        });

        it("returns 404 when the product does not exist", async () => {
            vi.mocked(productRepository.findById)
                .mockResolvedValue(null);

            const response = await request(app)
                .get(`/api/products/${uuid(999)}`)
                .expect(404);

            expect(response.body.error.code)
                .toBe("PRODUCT_NOT_FOUND");
        });
    });

    describe("Error handling", () => {
        it("returns 404 for an unknown route", async () => {
            const response = await request(app)
                .get("/api/inexistent")
                .expect(404);

            expect(response.body.error.code)
                .toBe("ROUTE_NOT_FOUND");
        });

        it("returns a controlled 500 response on repository failure", async () => {
            vi.mocked(productRepository.findAll)
                .mockRejectedValue(new Error("Database unavailable"));

            const logger = vi.spyOn(console, "error")
                .mockImplementation(() => { });

            try {
                const response = await request(app)
                    .get("/api/products")
                    .expect(500);

                expect(response.body.error.code)
                    .toBe("INTERNAL_SERVER_ERROR");

                expect(response.body.error.message)
                    .toBe("An unexpected error occurred");
            } finally {
                logger.mockRestore();
            }
        });
    });
});