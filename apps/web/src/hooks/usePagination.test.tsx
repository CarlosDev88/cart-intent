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

import { usePagination } from "./usePagination";

afterEach(cleanup);

// Simulamos el router sin utilizar el navegador real.

function renderPagination(path: string) {
    function Wrapper({ children }: PropsWithChildren) {
        return (
            <MemoryRouter initialEntries={[path]}>
                {children}
            </MemoryRouter>
        );
    }

    return renderHook(
        () => ({
            ...usePagination(),
            search: useLocation().search,
            navigate: useNavigate(),
        }),
        { wrapper: Wrapper },
    );
}

describe("usePagination", () => {
    it("defaults to the first page", () => {
        const { result } = renderPagination("/");

        expect(result.current.page).toBe(1);
    });

    it("reads the page from the URL", () => {
        const { result } = renderPagination("/?page=3");

        expect(result.current.page).toBe(3);
    });

    it.each([
        "0",
        "-1",
        "1.5",
        "abc",
        "100001",
        "",
    ])("rejects invalid page %s", (page) => {
        const { result } = renderPagination(
            `/?page=${page}`,
        );

        expect(result.current.page).toBe(1);
    });

    it("rejects repeated page parameters", () => {
        const { result } = renderPagination(
            "/?page=2&page=3",
        );

        expect(result.current.page).toBe(1);
    });

    it("updates the URL when changing pages", async () => {
        const { result } = renderPagination("/");

        await act(async () => {
            result.current.setPage(3);
        });

        expect(result.current.page).toBe(3);
        expect(result.current.search).toBe("?page=3");
    });

    it("preserves other URL parameters", async () => {
        const { result } = renderPagination(
            "/?dept=mercado",
        );

        await act(async () => {
            result.current.setPage(2);
        });

        const params = new URLSearchParams(
            result.current.search,
        );

        expect(params.get("dept")).toBe("mercado");
        expect(params.get("page")).toBe("2");
    });

    it("removes the page parameter on the first page", async () => {
        const { result } = renderPagination("/?page=2");

        await act(async () => {
            result.current.setPage(1);
        });

        expect(result.current.page).toBe(1);
        expect(result.current.search).toBe("");
    });

    it("ignores invalid page changes", async () => {
        const { result } = renderPagination("/?page=2");

        await act(async () => {
            result.current.setPage(0);
        });

        expect(result.current.page).toBe(2);
    });

    it("restores the previous page when navigating back", async () => {
        const { result } = renderPagination("/?page=2");

        await act(async () => {
            result.current.setPage(3);
        });

        await act(async () => {
            result.current.navigate(-1);
        });

        expect(result.current.page).toBe(2);
    });
});
