import { describe, expect, it } from "vitest";

import { createShareUrl } from "./shareUrl";

const origin = "https://cartintent.example";

const orderFormId =
    "11111111-1111-4111-8111-111111111111";

const otherOrderFormId =
    "22222222-2222-4222-8222-222222222222";

describe("createShareUrl", () => {
    it("creates an absolute catalog URL without a cart", () => {
        const result = createShareUrl({
            origin,
            pathname: "/",
            search: "",
            orderFormId: null,
        });

        expect(result).toBe(`${origin}/`);
    });

    it("preserves filters, pagination, sorting, view and cart", () => {
        const result = createShareUrl({
            origin,
            pathname: "/",
            search:
                "?dept=supermercado" +
                "&category=despensa" +
                "&brand=Diana" +
                "&min=1000" +
                "&max=50000" +
                "&sort=price-desc" +
                "&page=3" +
                "&view=list",
            orderFormId,
        });

        const url = new URL(result);

        expect(Object.fromEntries(url.searchParams)).toEqual({
            dept: "supermercado",
            category: "despensa",
            brand: "Diana",
            min: "1000",
            max: "50000",
            sort: "price-desc",
            page: "3",
            view: "list",
            orderFormId,
        });
    });

    it("preserves multiple values for the same filter", () => {
        const result = createShareUrl({
            origin,
            pathname: "/",
            search:
                "?category=ropa" +
                "&category=calzado" +
                "&brand=MarcaA" +
                "&brand=MarcaB" +
                "&color=%23000000" +
                "&color=%23ffffff" +
                "&sizeAttr=M" +
                "&sizeAttr=L",
            orderFormId: null,
        });

        const { searchParams } = new URL(result);

        expect(searchParams.getAll("category")).toEqual([
            "ropa",
            "calzado",
        ]);

        expect(searchParams.getAll("brand")).toEqual([
            "MarcaA",
            "MarcaB",
        ]);

        expect(searchParams.getAll("color")).toEqual([
            "#000000",
            "#ffffff",
        ]);

        expect(searchParams.getAll("sizeAttr")).toEqual([
            "M",
            "L",
        ]);
    });

    it("preserves search terms, special characters and hash", () => {
        const result = createShareUrl({
            origin,
            pathname: "/s",
            search: "?q=caf%C3%A9+%26+leche&page=2",
            hash: "#productos",
            orderFormId,
        });

        const url = new URL(result);

        expect(url.pathname).toBe("/s");
        expect(url.searchParams.get("q")).toBe("café & leche");
        expect(url.searchParams.get("page")).toBe("2");
        expect(url.searchParams.get("orderFormId")).toBe(orderFormId);
        expect(url.hash).toBe("#productos");
    });

    it("replaces obsolete or duplicated cart identifiers", () => {
        const result = createShareUrl({
            origin,
            pathname: "/",
            search:
                `?orderFormId=${otherOrderFormId}` +
                `&orderFormId=${otherOrderFormId}` +
                "&page=2",
            orderFormId,
        });

        const { searchParams } = new URL(result);

        expect(searchParams.getAll("orderFormId")).toEqual([
            orderFormId,
        ]);

        expect(searchParams.get("page")).toBe("2");
    });

    it("removes an obsolete cart identifier when no cart exists", () => {
        const result = createShareUrl({
            origin,
            pathname: "/",
            search: `?orderFormId=${orderFormId}&page=2`,
            orderFormId: null,
        });

        const { searchParams } = new URL(result);

        expect(searchParams.has("orderFormId")).toBe(false);
        expect(searchParams.get("page")).toBe("2");
    });

    it("rejects invalid cart identifiers", () => {
        expect(() =>
            createShareUrl({
                origin,
                pathname: "/",
                search: "",
                orderFormId: "invalid-id",
            }),
        ).toThrow();
    });

    it("rejects product detail pages", () => {
        expect(() =>
            createShareUrl({
                origin,
                pathname: `/producto/${orderFormId}`,
                search: "",
                orderFormId,
            }),
        ).toThrow();
    });

    it("rejects unsupported URL protocols", () => {
        expect(() =>
            createShareUrl({
                origin: "file:///catalog",
                pathname: "/",
                search: "",
                orderFormId: null,
            }),
        ).toThrow();
    });
});
