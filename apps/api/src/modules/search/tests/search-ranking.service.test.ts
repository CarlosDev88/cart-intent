import { describe, expect, it } from "vitest";

import {
    getRelevantLexicalMatches,
    rankSearchCandidates,
} from "../services/search-ranking.service.js";

// Verificamos que el ranking combine correctamente la búsqueda
// textual y semántica, dando prioridad a los productos relevantes
// y evitando mostrar productos que no correspondan con la
// intención de búsqueda del usuario.

describe("Search ranking", () => {
    describe("Lexical relevance", () => {
        it("keeps relevant lexical matches", () => {
            const matches = [
                {
                    productId: "1",
                    name: "Arroz Diana",
                    score: 0.65,
                    exactMatch: false,
                },
            ];

            expect(
                getRelevantLexicalMatches(matches),
            ).toHaveLength(1);
        });

        it("removes lexical matches with very low relevance", () => {
            const matches = [
                {
                    productId: "1",
                    name: "Cosmetiquera portátil",
                    score: 0.0000001,
                    exactMatch: false,
                },
            ];

            expect(
                getRelevantLexicalMatches(matches),
            ).toEqual([]);
        });

        it("preserves exact matches regardless of their score", () => {
            const matches = [
                {
                    productId: "1",
                    name: "Arroz",
                    score: 0,
                    exactMatch: true,
                },
            ];

            expect(
                getRelevantLexicalMatches(matches),
            ).toHaveLength(1);
        });
    });

    describe("Hybrid ranking", () => {
        it("prioritizes exact matches", () => {
            const result = rankSearchCandidates(
                [
                    {
                        productId: "1",
                        name: "Arroz",
                        score: 0.2,
                        exactMatch: true,
                    },
                    {
                        productId: "2",
                        name: "Arroz Diana",
                        score: 0.9,
                        exactMatch: false,
                    },
                ],
                [
                    {
                        productId: "1",
                        name: "Arroz",
                        similarity: 0.82,
                    },
                    {
                        productId: "2",
                        name: "Arroz Diana",
                        similarity: 0.95,
                    },
                ],
            );

            expect(result[0]?.productId).toBe("1");
        });

        it("uses semantic similarity to improve relevance ordering", () => {
            const result = rankSearchCandidates(
                [
                    {
                        productId: "1",
                        name: "Arroz Diana",
                        score: 0.5,
                        exactMatch: false,
                    },
                    {
                        productId: "2",
                        name: "Arroz Roa",
                        score: 0.5,
                        exactMatch: false,
                    },
                ],
                [
                    {
                        productId: "1",
                        name: "Arroz Diana",
                        similarity: 0.87,
                    },
                    {
                        productId: "2",
                        name: "Arroz Roa",
                        similarity: 0.95,
                    },
                ],
            );

            expect(
                result.map((product) => product.productId),
            ).toEqual(["2", "1"]);
        });

        it("excludes unrelated semantic matches when lexical matches exist", () => {
            const result = rankSearchCandidates(
                [
                    {
                        productId: "1",
                        name: "Lentejas Diana",
                        score: 0.65,
                        exactMatch: false,
                    },
                ],
                [
                    {
                        productId: "1",
                        name: "Lentejas Diana",
                        similarity: 0.84,
                    },
                    {
                        productId: "2",
                        name: "Ropa interior femenina",
                        similarity: 0.95,
                    },
                ],
            );

            expect(
                result.map((product) => product.productId),
            ).toEqual(["1"]);
        });

        it("preserves relevant lexical matches without embeddings", () => {
            const result = rankSearchCandidates(
                [
                    {
                        productId: "1",
                        name: "Arroz Diana",
                        score: 0.5,
                        exactMatch: false,
                    },
                ],
                [],
            );

            expect(result).toHaveLength(1);
            expect(result[0]?.productId).toBe("1");
        });

        it("orders lexical matches by relevance without embeddings", () => {
            const result = rankSearchCandidates(
                [
                    {
                        productId: "1",
                        name: "Arroz Diana",
                        score: 0.3,
                        exactMatch: false,
                    },
                    {
                        productId: "2",
                        name: "Arroz Roa",
                        score: 0.7,
                        exactMatch: false,
                    },
                ],
                [],
            );

            expect(
                result.map((product) => product.productId),
            ).toEqual(["2", "1"]);
        });
    });

    describe("Semantic fallback", () => {
        it("accepts relevant semantic matches without lexical matches", () => {
            const result = rankSearchCandidates(
                [],
                [
                    {
                        productId: "1",
                        name: "Calzado deportivo",
                        similarity: 0.95,
                    },
                ],
            );

            expect(result).toHaveLength(1);
            expect(result[0]?.productId).toBe("1");
        });

        it("removes semantic matches below the similarity threshold", () => {
            const result = rankSearchCandidates(
                [],
                [
                    {
                        productId: "1",
                        name: "Producto relevante",
                        similarity: 0.95,
                    },
                    {
                        productId: "2",
                        name: "Producto irrelevante",
                        similarity: 0.80,
                    },
                ],
            );

            expect(
                result.map((product) => product.productId),
            ).toEqual(["1"]);
        });

        it("prevents semantic-only results when fallback is disabled", () => {
            const result = rankSearchCandidates(
                [],
                [
                    {
                        productId: "1",
                        name: "Producto irrelevante",
                        similarity: 0.99,
                    },
                ],
                false,
            );

            expect(result).toEqual([]);
        });

        it("returns an empty result when no matches exist", () => {
            expect(
                rankSearchCandidates([], []),
            ).toEqual([]);
        });
    });

    describe("Deterministic ordering", () => {
        it("uses product ID to resolve relevance ties", () => {
            const result = rankSearchCandidates(
                [
                    {
                        productId: "2",
                        name: "Arroz Roa",
                        score: 0.5,
                        exactMatch: false,
                    },
                    {
                        productId: "1",
                        name: "Arroz Diana",
                        score: 0.5,
                        exactMatch: false,
                    },
                ],
                [],
            );

            expect(
                result.map((product) => product.productId),
            ).toEqual(["1", "2"]);
        });
    });
});