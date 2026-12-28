import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import { searchService } from "../services/search.service.js";
import { searchRepository } from "../repositories/search.repository.js";

import { productRepository } from
    "../../catalog/repositories/product.repository.js";

import { embeddingService } from
    "../../../infrastructure/embeddings/embedding.service.js";
import { filterService } from "../../filters/services/filter.service.js";

// Verificamos cómo el servicio coordina la búsqueda textual,
// la búsqueda vectorial y la búsqueda flexible.
//
// Simulamos los repositorios y el modelo de embeddings para
// probar las reglas de negocio de manera independiente.

const vector = Array.from(
    { length: 384 },
    (_, index) => index === 0 ? 1 : 0,
);

describe("Search service", () => {
    beforeEach(() => {
        vi.spyOn(searchRepository, "findLexicalMatches")
            .mockResolvedValue([]);

        vi.spyOn(searchRepository, "findSemanticMatches")
            .mockResolvedValue([]);

        vi.spyOn(embeddingService, "encodeQuery")
            .mockResolvedValue(vector);

        vi.spyOn(productRepository, "findByIds")
            .mockResolvedValue([]);

        vi.spyOn(filterService, "resolve")
            .mockResolvedValue({
                productIds: [],
                total: 0,
                filters: [],
                matchedSkuIds: new Map(),
            });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("executes lexical search using the user's query", async () => {
        await searchService.search({
            q: "arroz",
            page: 1,
        });

        expect(
            vi.mocked(searchRepository.findLexicalMatches)
                .mock.calls[0]?.[0],
        ).toBe("arroz");
    });

    it("generates an embedding for the search query", async () => {
        await searchService.search({
            q: "lentejas",
            page: 1,
        });

        expect(
            embeddingService.encodeQuery,
        ).toHaveBeenCalledWith("lentejas");
    });

    it("uses the generated vector for semantic search", async () => {
        await searchService.search({
            q: "arroz",
            page: 1,
        });

        expect(
            vi.mocked(searchRepository.findSemanticMatches)
                .mock.calls[0]?.[0],
        ).toEqual(vector);
    });

    it("returns an empty response when no matches exist", async () => {
        const result = await searchService.search({
            q: "qzxw987",
            page: 1,
        });

        expect(result.products).toEqual([]);
        expect(result.total).toBe(0);
        expect(result.totalPages).toBe(0);
        expect(result.pageSize).toBe(20);
        expect(result.matchMode).toBe("none");
    });

    it("rejects semantic matches with insufficient relevance", async () => {
        vi.mocked(searchRepository.findSemanticMatches)
            .mockResolvedValue([
                {
                    productId: "1",
                    name: "Producto irrelevante",
                    similarity: 0.80,
                },
            ]);

        const result = await searchService.search({
            q: "qzxw987",
            page: 1,
        });

        expect(result.products).toEqual([]);
        expect(result.total).toBe(0);
        expect(result.matchMode).toBe("none");
    });

    it("attempts relaxed search when strict matching fails", async () => {
        await searchService.search({
            q: "nevera fucsia",
            page: 1,
        });

        expect(
            searchRepository.findLexicalMatches,
        ).toHaveBeenCalledWith("nevera", true);
    });

    it("does not return unrelated products after failed relaxation", async () => {
        const result = await searchService.search({
            q: "tenis deportivos rojos",
            page: 1,
        });

        expect(
            searchRepository.findLexicalMatches,
        ).toHaveBeenCalledWith("tenis deportivos", true);

        expect(
            embeddingService.encodeQuery,
        ).not.toHaveBeenCalled();

        expect(result.products).toEqual([]);
        expect(result.matchMode).toBe("none");
    });

    it("falls back to lexical search when the embedding model fails", async () => {
        vi.mocked(embeddingService.encodeQuery)
            .mockRejectedValue(
                new Error("Embedding model unavailable"),
            );

        const result = await searchService.search({
            q: "arroz",
            page: 1,
        });

        expect(result.searchMode).toBe("lexical");

        expect(
            searchRepository.findSemanticMatches,
        ).not.toHaveBeenCalled();
    });

    it("preserves the requested page", async () => {
        const result = await searchService.search({
            q: "leche",
            page: 3,
        });

        expect(result.page).toBe(3);
        expect(result.pageSize).toBe(20);
    });

    it("propagates repository failures", async () => {
        vi.mocked(searchRepository.findLexicalMatches)
            .mockRejectedValue(
                new Error("Database unavailable"),
            );

        await expect(
            searchService.search({
                q: "arroz",
                page: 1,
            }),
        ).rejects.toThrow("Database unavailable");
    });
});