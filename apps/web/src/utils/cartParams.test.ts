import { describe, expect, it } from "vitest";

import {
    readOrderFormId,
    writeOrderFormId,
    withOrderFormId,
} from "./cartParams";

import {
    orderFormId,
    otherOrderFormId,
} from "../test/fixtures/cart.fixture";

describe("Cart URL parameters", () => {
    it("reads a valid order form identifier", () => {
        const params = new URLSearchParams({
            orderFormId,
        });

        expect(readOrderFormId(params)).toBe(orderFormId);
    });

    it("returns null when the identifier is absent", () => {
        expect(
            readOrderFormId(new URLSearchParams("page=2")),
        ).toBeNull();
    });

    it.each(["invalid", "", "123"])(
        "rejects invalid identifier: %s",
        (value) => {
            const params = new URLSearchParams({
                orderFormId: value,
            });

            expect(readOrderFormId(params)).toBeNull();
        },
    );

    it("rejects duplicated identifiers", () => {
        const params = new URLSearchParams();

        params.append("orderFormId", orderFormId);
        params.append("orderFormId", otherOrderFormId);

        expect(readOrderFormId(params)).toBeNull();
    });

    it("preserves existing catalog parameters", () => {
        const original = new URLSearchParams(
            "page=3&sort=price-asc&dept=supermercado&view=list",
        );

        const next = writeOrderFormId(
            original,
            orderFormId,
        );

        expect(next.get("orderFormId")).toBe(orderFormId);
        expect(next.get("page")).toBe("3");
        expect(next.get("sort")).toBe("price-asc");
        expect(next.get("dept")).toBe("supermercado");
        expect(next.get("view")).toBe("list");
    });

    it("does not mutate the original parameters", () => {
        const original = new URLSearchParams("page=2");

        writeOrderFormId(original, orderFormId);

        expect(original.toString()).toBe("page=2");
    });

    it("replaces an existing identifier", () => {
        const original = new URLSearchParams({
            orderFormId,
        });

        const next = writeOrderFormId(
            original,
            otherOrderFormId,
        );

        expect(next.getAll("orderFormId")).toEqual([
            otherOrderFormId,
        ]);
    });

    it("removes only the order form identifier", () => {
        const original = new URLSearchParams({
            page: "3",
            orderFormId,
        });

        const next = writeOrderFormId(original, null);

        expect(next.has("orderFormId")).toBe(false);
        expect(next.get("page")).toBe("3");
    });

    it("preserves the destination pathname, query and hash", () => {
        const result = withOrderFormId(
            "/s?q=arroz&page=2#resultados",
            orderFormId,
        );

        const url = new URL(result, "https://example.test");

        expect(url.pathname).toBe("/s");
        expect(url.searchParams.get("q")).toBe("arroz");
        expect(url.searchParams.get("page")).toBe("2");
        expect(url.searchParams.get("orderFormId")).toBe(
            orderFormId,
        );
        expect(url.hash).toBe("#resultados");
    });

    it("does not introduce an identifier when no cart exists", () => {
        expect(
            withOrderFormId("/?page=2", null),
        ).toBe("/?page=2");
    });

    it("replaces stale identifiers in internal links", () => {
        const result = withOrderFormId(
            `/?orderFormId=${otherOrderFormId}`,
            orderFormId,
        );

        const url = new URL(result, "https://example.test");

        expect(
            url.searchParams.getAll("orderFormId"),
        ).toEqual([orderFormId]);
    });
});
