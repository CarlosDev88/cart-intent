import { describe, expect, it } from "vitest";

import {
    parseSearchQuery,
    getRelaxedSearchQuery,
} from "../services/query-parser.service.js";

// Verificamos que las consultas ingresadas por el usuario
// se normalicen correctamente, que los sinónimos permitan
// encontrar los mismos productos y que la búsqueda flexible
// conserve la intención principal de la consulta.

describe("Search query parser", () => {
    describe("Query normalization", () => {
        it("normalizes uppercase letters and accents", () => {
            const result = parseSearchQuery("  PORTÁTIL  ");

            expect(result.normalized).toBe("portatil");
        });

        it("extracts individual search terms", () => {
            const result = parseSearchQuery(
                "tenis deportivos rojos",
            );

            expect(result.terms).toEqual([
                "tenis",
                "deportivos",
                "rojos",
            ]);
        });

        it("returns no terms for an empty query", () => {
            expect(parseSearchQuery("").terms).toEqual([]);
        });

        it("returns no terms for punctuation only", () => {
            expect(parseSearchQuery("!@#$%").terms).toEqual([]);
        });
    });

    describe("Synonym expansion", () => {
        it.each([
            ["camiseta", "playera"],
            ["portátil", "laptop"],
            ["nevera", "refrigerador"],
            ["tenis", "zapatillas"],
        ])(
            "expands %s and %s into the same search expression",
            (first, second) => {
                expect(
                    parseSearchQuery(first).searchTerms,
                ).toBe(
                    parseSearchQuery(second).searchTerms,
                );
            },
        );

        it("preserves AND between different search concepts", () => {
            const result = parseSearchQuery("tenis rojos");

            expect(result.searchTerms).toContain(" & ");
            expect(result.searchTerms).toContain("rojos");
        });
    });

    describe("Relaxed search", () => {
        it.each([
            ["tenis deportivos rojos", "tenis deportivos"],
            ["nevera fucsia", "nevera"],
            ["camiseta azul", "camiseta"],
            ["laptop negra", "laptop"],
        ])(
            "relaxes %s while preserving product identity",
            (query, expected) => {
                expect(
                    getRelaxedSearchQuery(query),
                ).toBe(expected);
            },
        );

        it.each([
            "rojo",
            "arroz",
            "lentejas",
            "qzxw987",
        ])(
            "does not unnecessarily relax %s",
            (query) => {
                expect(
                    getRelaxedSearchQuery(query),
                ).toBeNull();
            },
        );
    });
});