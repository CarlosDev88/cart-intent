import { describe, expect, it } from "vitest";

import {
    normalizeSearchTerm,
    readSearchTerm,
    createSearchPath,
} from "./searchParams";

const orderFormId =
    "11111111-1111-4111-8111-111111111111";

describe("searchParams", () => {
    it("normalizes whitespace while preserving the search term", () => {
        expect(
            normalizeSearchTerm("  café   con leche  "),
        ).toBe("café con leche");
    });

    it("rejects empty, oversized and duplicated search terms", () => {
        expect(normalizeSearchTerm("   ")).toBe("");
        expect(normalizeSearchTerm("a".repeat(201))).toBe("");

        expect(
            readSearchTerm(
                new URLSearchParams("q=leche&q=arroz"),
            ),
        ).toBe("");
    });

    it("creates a new search preserving the cart and view", () => {
        const path = createSearchPath(
            "agua mineral",
            orderFormId,
            "list",
        );

        const url = new URL(
            path,
            "https://cartintent.example",
        );

        expect(url.pathname).toBe("/s");

        expect(
            Object.fromEntries(url.searchParams),
        ).toEqual({
            q: "agua mineral",
            view: "list",
            orderFormId,
        });
    });

    it("returns to the catalog without creating or losing a cart", () => {
        expect(
            createSearchPath("", orderFormId),
        ).toBe(`/?orderFormId=${orderFormId}`);

        expect(
            createSearchPath("", null),
        ).toBe("/");

        expect(
            createSearchPath("leche", null),
        ).toBe("/s?q=leche");
    });
});
