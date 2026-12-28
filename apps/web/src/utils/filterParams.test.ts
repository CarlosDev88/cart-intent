import { describe, expect, it } from "vitest";

import {
    parseFilterParams,
    writeFilterParams,
    toggleFilterOption,
} from "./filterParams";

describe("Filter URL parameters", () => {
    it("reads a single department", () => {
        const result = parseFilterParams(
            new URLSearchParams("dept=mercado"),
        );

        expect(result.dept).toBe("mercado");
    });

    it("reads repeated filter values", () => {
        const result = parseFilterParams(
            new URLSearchParams("brand=diana&brand=roa"),
        );

        expect(result.brand).toEqual(["diana", "roa"]);
    });

    it("removes duplicated values", () => {
        const result = parseFilterParams(
            new URLSearchParams("brand=roa&brand=roa"),
        );

        expect(result.brand).toEqual(["roa"]);
    });

    it("parses numeric prices", () => {
        const result = parseFilterParams(
            new URLSearchParams("min=0&max=50000"),
        );

        expect(result.min).toBe(0);
        expect(result.max).toBe(50000);
    });

    it("rejects invalid price ranges", () => {
        expect(
            parseFilterParams(
                new URLSearchParams("min=50000&max=10000"),
            ),
        ).toEqual({});
    });

    it("rejects repeated departments", () => {
        expect(
            parseFilterParams(
                new URLSearchParams("dept=ropa&dept=mercado"),
            ),
        ).toEqual({});
    });

    it("serializes filters in a consistent order", () => {
        const params = writeFilterParams({
            brand: ["roa", "diana", "roa"],
        });

        expect(params.getAll("brand")).toEqual([
            "diana",
            "roa",
        ]);
    });

    it("encodes special characters", () => {
        const params = writeFilterParams({
            color: ["#000000"],
        });

        expect(params.toString()).toBe(
            "color=%23000000",
        );
    });

    it("preserves search and pagination parameters", () => {
        const params = writeFilterParams(
            { brand: ["diana"] },
            new URLSearchParams("q=arroz&page=2"),
        );

        expect(params.get("q")).toBe("arroz");
        expect(params.get("page")).toBe("2");
    });

    it("removes previous filters", () => {
        const params = writeFilterParams(
            {},
            new URLSearchParams("dept=mercado&brand=diana"),
        );

        expect(params.toString()).toBe("");
    });

    it("does not mutate the original URL parameters", () => {
        const original = new URLSearchParams("dept=mercado");

        writeFilterParams({}, original);

        expect(original.get("dept")).toBe("mercado");
    });

    it("replaces the selected department", () => {
        const result = toggleFilterOption(
            { dept: "mercado", category: ["arroz"] },
            "dept",
            "ropa",
        );

        expect(result.dept).toBe("ropa");
        expect(result.category).toBeUndefined();
    });

    it("removes the selected department and categories", () => {
        const result = toggleFilterOption(
            { dept: "mercado", category: ["arroz"] },
            "dept",
            "mercado",
        );

        expect(result.dept).toBeUndefined();
        expect(result.category).toBeUndefined();
    });

    it("adds multiple brands without losing previous ones", () => {
        const result = toggleFilterOption(
            { brand: ["diana"] },
            "brand",
            "roa",
        );

        expect(result.brand).toEqual(["diana", "roa"]);
    });

    it("removes a selected filter option", () => {
        const result = toggleFilterOption(
            { brand: ["diana", "roa"] },
            "brand",
            "diana",
        );

        expect(result.brand).toEqual(["roa"]);
    });

    it("removes the filter when its last value is deselected", () => {
        const result = toggleFilterOption(
            { color: ["#000000"] },
            "color",
            "#000000",
        );

        expect(result.color).toBeUndefined();
    });
});
