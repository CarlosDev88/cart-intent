import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import request from "supertest";

import {
    searchResponseSchema,
    type SearchResponse,
} from "@cart-intent/shared";

import { app } from "../../../app.js";
import { searchService } from "../services/search.service.js";

// Verificamos el comportamiento del endpoint de búsqueda,
// validando los parámetros recibidos, el contrato de respuesta,
// la paginación y el manejo de errores HTTP.
//
// Simulamos el servicio para ejecutar estas pruebas sin depender
// de PostgreSQL ni del modelo de embeddings.

const emptyResponse: SearchResponse = {
    products: [],
    filters: [],
    total: 0,
    page: 1,
    pageSize: 20,
    totalPages: 0,
    searchMode: "lexical",
    matchMode: "none",
};

describe("GET /api/search", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe("Successful requests", () => {
        it("returns HTTP 200 for a valid search query", async () => {
            const spy = vi
                .spyOn(searchService, "search")
                .mockResolvedValue(emptyResponse);

            const response = await request(app)
                .get("/api/search")
                .query({ q: "arroz" });

            expect(response.status).toBe(200);

            expect(spy).toHaveBeenCalledWith({
                q: "arroz",
                page: 1,
            });

            expect(
                searchResponseSchema.safeParse(response.body)
                    .success,
            ).toBe(true);
        });

        it("uses page 1 by default", async () => {
            const spy = vi
                .spyOn(searchService, "search")
                .mockResolvedValue(emptyResponse);

            await request(app)
                .get("/api/search")
                .query({ q: "leche" });

            expect(spy).toHaveBeenCalledWith({
                q: "leche",
                page: 1,
            });
        });

        it("passes the requested page to the service", async () => {
            const spy = vi
                .spyOn(searchService, "search")
                .mockResolvedValue({
                    ...emptyResponse,
                    page: 2,
                });

            const response = await request(app)
                .get("/api/search")
                .query({ q: "leche", page: 2 });

            expect(response.status).toBe(200);

            expect(spy).toHaveBeenCalledWith({
                q: "leche",
                page: 2,
            });

            expect(response.body.page).toBe(2);
            expect(response.body.pageSize).toBe(20);
        });

        it("returns an empty result instead of HTTP 404", async () => {
            vi.spyOn(searchService, "search")
                .mockResolvedValue(emptyResponse);

            const response = await request(app)
                .get("/api/search")
                .query({ q: "qzxw987" });

            expect(response.status).toBe(200);
            expect(response.body.products).toEqual([]);
            expect(response.body.total).toBe(0);
            expect(response.body.totalPages).toBe(0);
            expect(response.body.matchMode).toBe("none");
        });

        it("trims whitespace from the search query", async () => {
            const spy = vi
                .spyOn(searchService, "search")
                .mockResolvedValue(emptyResponse);

            const response = await request(app)
                .get("/api/search")
                .query({ q: "  lentejas  " });

            expect(response.status).toBe(200);

            expect(spy).toHaveBeenCalledWith({
                q: "lentejas",
                page: 1,
            });
        });
    });

    describe("Search query validation", () => {
        it.each([
            "/api/search",
            "/api/search?q=",
            "/api/search?q=%20%20%20",
            "/api/search?q=arroz&q=leche",
        ])("rejects invalid query: %s", async (url) => {
            const spy = vi
                .spyOn(searchService, "search")
                .mockResolvedValue(emptyResponse);

            const response = await request(app).get(url);

            expect(response.status).toBe(400);
            expect(spy).not.toHaveBeenCalled();
        });

        it("rejects queries longer than 200 characters", async () => {
            const spy = vi
                .spyOn(searchService, "search")
                .mockResolvedValue(emptyResponse);

            const response = await request(app)
                .get("/api/search")
                .query({ q: "a".repeat(201) });

            expect(response.status).toBe(400);
            expect(spy).not.toHaveBeenCalled();
        });
    });

    describe("Pagination validation", () => {
        it.each(["0", "-1", "1.5", "abc", "100001"])(
            "rejects invalid page: %s",
            async (page) => {
                const spy = vi
                    .spyOn(searchService, "search")
                    .mockResolvedValue(emptyResponse);

                const response = await request(app)
                    .get("/api/search")
                    .query({ q: "arroz", page });

                expect(response.status).toBe(400);
                expect(spy).not.toHaveBeenCalled();
            },
        );
    });

    describe("Error handling", () => {
        it("returns HTTP 500 when the search service fails", async () => {
            vi.spyOn(searchService, "search")
                .mockRejectedValue(
                    new Error("Unexpected search error"),
                );

            const response = await request(app)
                .get("/api/search")
                .query({ q: "arroz" });

            expect(response.status).toBe(500);
        });
    });
});