import { afterEach, describe, expect, it } from "vitest";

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

import type { PropsWithChildren } from "react";

import { useCatalogToolbar } from "./useCatalogToolbar";

afterEach(cleanup);

function renderToolbar(path = "/") {
    function Wrapper({ children }: PropsWithChildren) {
        return (
            <MemoryRouter initialEntries={[path]}>
                {children}
            </MemoryRouter>
        );
    }

    return renderHook(
        () => ({
            ...useCatalogToolbar(),
            search: useLocation().search,
            navigate: useNavigate(),
        }),
        { wrapper: Wrapper },
    );
}

describe("useCatalogToolbar", () => {
    it("uses default sorting and grid view", () => {
        const { result } = renderToolbar();

        expect(result.current.sort).toBe("default");
        expect(result.current.view).toBe("grid");
    });

    it.each([
        "default",
        "price-asc",
        "price-desc",
        "name-asc",
        "name-desc",
    ] as const)("reads sorting value %s", (sort) => {
        const { result } = renderToolbar(
            `/?sort=${sort}`,
        );

        expect(result.current.sort).toBe(sort);
    });

    it("reads list view from the URL", () => {
        const { result } = renderToolbar("/?view=list");

        expect(result.current.view).toBe("list");
    });

    it.each([
        "sort=invalid",
        "sort=",
        "sort=price-asc&sort=price-desc",
    ])("rejects invalid sorting: %s", (query) => {
        const { result } = renderToolbar(`/?${query}`);

        expect(result.current.sort).toBe("default");
    });

    it.each([
        "view=invalid",
        "view=",
        "view=list&view=grid",
    ])("rejects invalid view: %s", (query) => {
        const { result } = renderToolbar(`/?${query}`);

        expect(result.current.view).toBe("grid");
    });

    it("resets pagination and preserves filters when sorting", async () => {
        const { result } = renderToolbar(
            "/?dept=bebidas&brand=diana&page=3&view=list",
        );

        await act(async () => {
            result.current.setSort("price-asc");
        });

        const params = new URLSearchParams(
            result.current.search,
        );

        expect(params.get("sort")).toBe("price-asc");
        expect(params.has("page")).toBe(false);
        expect(params.get("dept")).toBe("bebidas");
        expect(params.get("brand")).toBe("diana");
        expect(params.get("view")).toBe("list");
    });

    it("preserves pagination and sorting when changing view", async () => {
        const { result } = renderToolbar(
            "/?dept=bebidas&page=3&sort=price-desc",
        );

        await act(async () => {
            result.current.setView("list");
        });

        const params = new URLSearchParams(
            result.current.search,
        );

        expect(params.get("view")).toBe("list");
        expect(params.get("page")).toBe("3");
        expect(params.get("sort")).toBe("price-desc");
        expect(params.get("dept")).toBe("bebidas");
    });

    it("removes the sort parameter when selecting default", async () => {
        const { result } = renderToolbar(
            "/?sort=price-asc&page=2",
        );

        await act(async () => {
            result.current.setSort("default");
        });

        expect(result.current.search).toBe("");
    });

    it("removes the view parameter when selecting grid", async () => {
        const { result } = renderToolbar(
            "/?view=list&page=2",
        );

        await act(async () => {
            result.current.setView("grid");
        });

        expect(result.current.search).toBe("?page=2");
    });

    it("does not reset pagination when selecting the current sort", async () => {
        const { result } = renderToolbar(
            "/?sort=price-asc&page=3",
        );

        await act(async () => {
            result.current.setSort("price-asc");
        });

        expect(result.current.search)
            .toBe("?sort=price-asc&page=3");
    });

    it("does not change the URL when selecting the current view", async () => {
        const { result } = renderToolbar(
            "/?view=list&page=3",
        );

        await act(async () => {
            result.current.setView("list");
        });

        expect(result.current.search)
            .toBe("?view=list&page=3");
    });

    it("restores sorting and view through browser history", async () => {
        const { result } = renderToolbar();

        await act(async () => {
            result.current.setSort("price-desc");
        });

        await act(async () => {
            result.current.setView("list");
        });

        await act(async () => {
            result.current.navigate(-1);
        });

        expect(result.current.sort).toBe("price-desc");
        expect(result.current.view).toBe("grid");

        await act(async () => {
            result.current.navigate(-1);
        });

        expect(result.current.sort).toBe("default");

        await act(async () => {
            result.current.navigate(1);
        });

        expect(result.current.sort).toBe("price-desc");
    });
});
