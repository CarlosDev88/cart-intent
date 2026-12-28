import { createElement, type PropsWithChildren } from "react";

import {
    afterEach,
    describe,
    expect,
    it,
} from "vitest";

import {
    act,
    cleanup,
    renderHook,
} from "@testing-library/react";

import {
    MemoryRouter,
    useLocation,
    useNavigate,
} from "react-router-dom";

import { useCatalogFilters } from "./useCatalogFilters";

afterEach(cleanup);

function renderFilters(path = "/") {
    function Wrapper({ children }: PropsWithChildren) {
        return createElement(
            MemoryRouter,
            { initialEntries: [path] },
            children,
        );
    }

    return renderHook(
        () => ({
            ...useCatalogFilters(),
            search: useLocation().search,
            navigate: useNavigate(),
        }),
        { wrapper: Wrapper },
    );
}

describe("useCatalogFilters", () => {
    it("starts without applied filters", () => {
        const { result } = renderFilters();

        expect(result.current.hasFilters).toBe(false);
    });

    it("reads filters from the URL", () => {
        const { result } = renderFilters(
            "/?dept=mercado&brand=diana",
        );

        expect(result.current.filters.dept).toBe("mercado");
        expect(result.current.filters.brand).toEqual(["diana"]);
    });

    it("applies filters to the URL", async () => {
        const { result } = renderFilters();

        await act(async () => {
            result.current.applyFilters({ dept: "mercado" });
        });

        expect(result.current.search).toBe("?dept=mercado");
    });

    it("resets pagination when filters change", async () => {
        const { result } = renderFilters("/?page=3");

        await act(async () => {
            result.current.toggleOption("dept", "mercado");
        });

        const params = new URLSearchParams(
            result.current.search,
        );

        expect(params.has("page")).toBe(false);
        expect(params.get("dept")).toBe("mercado");
    });

    it("preserves the search term", async () => {
        const { result } = renderFilters("/s?q=arroz");

        await act(async () => {
            result.current.toggleOption("brand", "diana");
        });

        const params = new URLSearchParams(
            result.current.search,
        );

        expect(params.get("q")).toBe("arroz");
    });

    it("clears all applied filters", async () => {
        const { result } = renderFilters(
            "/?dept=mercado&brand=diana",
        );

        await act(async () => {
            result.current.clearFilters();
        });

        expect(result.current.hasFilters).toBe(false);
        expect(result.current.search).toBe("");
    });

    it("rejects an invalid price range", async () => {
        const { result } = renderFilters("/?dept=mercado");

        await act(async () => {
            expect(
                result.current.applyFilters({
                    min: 50000,
                    max: 10000,
                }),
            ).toBe(false);
        });

        expect(result.current.search).toBe("?dept=mercado");
    });

    it("clears categories when deselecting a department", async () => {
        const { result } = renderFilters(
            "/?dept=mercado&category=arroz",
        );

        await act(async () => {
            result.current.toggleOption("dept", "mercado");
        });

        expect(result.current.filters.dept).toBeUndefined();
        expect(result.current.filters.category).toBeUndefined();
    });

    it("restores filters when navigating back", async () => {
        const { result } = renderFilters("/?dept=mercado");

        await act(async () => {
            result.current.toggleOption("dept", "ropa");
        });

        await act(async () => {
            result.current.navigate(-1);
        });

        expect(result.current.filters.dept).toBe("mercado");
    });
});
