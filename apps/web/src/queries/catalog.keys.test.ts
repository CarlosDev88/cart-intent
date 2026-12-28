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
