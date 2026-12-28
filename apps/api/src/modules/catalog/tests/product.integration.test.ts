import { afterAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import request from "supertest";

import {
    productListResponseSchema,
    productDetailSchema,
    PRODUCT_PAGE_SIZE,
} from "@cart-intent/shared";

import { app } from "../../../app.js";
import { prisma } from "../../../infrastructure/database/prisma.js";

// Pruebas de integración con la base de datos real.
// Validamos las consultas, la paginación y las relaciones
// del catálogo sin utilizar mocks ni modificar registros.

describe("Catalog PostgreSQL integration", () => {
    afterAll(async () => {
        await prisma.$disconnect();
    });

    it("returns 20 products and the real database total", async () => {
        const total = await prisma.product.count({
            where: { isActive: true },
        });

        expect(total).toBeGreaterThanOrEqual(40);

        const response = await request(app)
            .get("/api/products")
            .expect(200);

        const data = productListResponseSchema.parse(response.body);

        expect(data.products).toHaveLength(20);
        expect(data.total).toBe(total);
        expect(data.totalPages).toBe(Math.ceil(total / 20));
    });

    it("does not repeat products across consecutive pages", async () => {
        const first = await request(app)
            .get("/api/products?page=1")
            .expect(200);

        const second = await request(app)
            .get("/api/products?page=2")
            .expect(200);

        const firstPage = productListResponseSchema.parse(first.body);
        const secondPage = productListResponseSchema.parse(second.body);

        const ids = [
            ...firstPage.products.map((product) => product.id),
            ...secondPage.products.map((product) => product.id),
        ];

        expect(ids).toHaveLength(40);
        expect(new Set(ids).size).toBe(40);
    });

    it("handles the last page and pages outside the available range", async () => {
        const total = await prisma.product.count({
            where: { isActive: true },
        });

        const lastPage = Math.ceil(total / PRODUCT_PAGE_SIZE);

        const response = await request(app)
            .get(`/api/products?page=${lastPage}`)
            .expect(200);

        const expectedLength =
            total - (lastPage - 1) * PRODUCT_PAGE_SIZE;

        expect(response.body.products).toHaveLength(expectedLength);

        const empty = await request(app)
            .get(`/api/products?page=${lastPage + 1}`)
            .expect(200);

        expect(empty.body.products).toEqual([]);
        expect(empty.body.total).toBe(total);
    });

    it("returns a real product and its active SKUs", async () => {
        const product = await prisma.product.findFirstOrThrow({
            where: {
                isActive: true,
            },
            select: {
                id: true,
                skus: {
                    where: { isActive: true },
                    select: { id: true },
                },
            },
        });

        const response = await request(app)
            .get(`/api/products/${product.id}`)
            .expect(200);

        const data = productDetailSchema.parse(response.body);

        expect(data.id).toBe(product.id);
        expect(data.skuCount).toBe(product.skus.length);

        expect(data.skus.map((sku) => sku.id).sort())
            .toEqual(product.skus.map((sku) => sku.id).sort());
    });

    it("returns 404 for a product missing from PostgreSQL", async () => {
        const response = await request(app)
            .get(`/api/products/${randomUUID()}`)
            .expect(404);

        expect(response.body.error.code).toBe("PRODUCT_NOT_FOUND");
    });
});