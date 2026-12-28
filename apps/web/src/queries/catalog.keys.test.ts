import { describe, expect, it } from "vitest";

import { catalogKeys } from "./catalog.keys";

describe("Catalog query keys", () => {
    it("creates different cache keys for different pages", () => {
        expect(catalogKeys.list(1)).not.toEqual(
            catalogKeys.list(2),
        );
    });

    it("creates different cache keys for different filters", () => {
        expect(
            catalogKeys.list(1, { dept: "mercado" }),
        ).not.toEqual(
            catalogKeys.list(1, { dept: "ropa" }),
        );
    });

    it("normalizes the order of multiple filter values", () => {
        expect(
            catalogKeys.list(1, {
                brand: ["diana", "roa"],
            }),
        ).toEqual(
            catalogKeys.list(1, {
                brand: ["roa", "diana"],
            }),
        );
    });

    it("removes duplicated values from the query key", () => {
        expect(
            catalogKeys.list(1, {
                brand: ["diana", "diana"],
            }),
        ).toEqual(
            catalogKeys.list(1, {
                brand: ["diana"],
            }),
        );
    });
});

describe("Catalog sorting query keys", () => {
    it("creates independent cache keys for different sorting values", () => {
        const keys = [
            catalogKeys.list(1, {}, "default"),
            catalogKeys.list(1, {}, "price-asc"),
            catalogKeys.list(1, {}, "price-desc"),
            catalogKeys.list(1, {}, "name-asc"),
            catalogKeys.list(1, {}, "name-desc"),
        ];

        expect(new Set(keys.map((key) => JSON.stringify(key))).size)
            .toBe(5);
    });

    it("normalizes the omitted default sorting value", () => {
        expect(catalogKeys.list(1))
            .toEqual(catalogKeys.list(1, {}, "default"));
    });

    it("combines normalized filters and sorting", () => {
        expect(
            catalogKeys.list(
                2,
                { brand: ["roa", "diana"] },
                "price-asc",
            ),
        ).toEqual(
            catalogKeys.list(
                2,
                { brand: ["diana", "roa"] },
                "price-asc",
            ),
        );
    });
});
