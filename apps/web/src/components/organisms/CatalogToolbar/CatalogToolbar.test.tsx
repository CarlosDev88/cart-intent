import {
    afterEach, describe, expect, it, vi,
} from "vitest";

import {
    cleanup, render, screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { CatalogToolbar } from "./CatalogToolbar";

afterEach(cleanup);

describe("CatalogToolbar", () => {
    it("renders sorting and view controls", () => {
        render(
            <CatalogToolbar
                sort="default"
                view="grid"
                onSortChange={vi.fn()}
                onViewChange={vi.fn()}
            />,
        );

        expect(
            screen.getByRole("combobox", {
                name: "Ordenar por",
            }),
        ).toBeInTheDocument();

        expect(
            screen.getByRole("group", {
                name: "Tipo de vista",
            }),
        ).toBeInTheDocument();
    });

    it("renders the optional filter control", () => {
        render(
            <CatalogToolbar
                sort="default"
                view="grid"
                onSortChange={vi.fn()}
                onViewChange={vi.fn()}
                filterControl={<button>Filtrar</button>}
            />,
        );

        expect(
            screen.getByRole("button", {
                name: "Filtrar",
            }),
        ).toBeInTheDocument();
    });

    it("keeps sorting and view callbacks independent", async () => {
        const user = userEvent.setup();
        const onSortChange = vi.fn();
        const onViewChange = vi.fn();

        render(
            <CatalogToolbar
                sort="default"
                view="grid"
                onSortChange={onSortChange}
                onViewChange={onViewChange}
            />,
        );

        await user.selectOptions(
            screen.getByRole("combobox"),
            "price-asc",
        );

        expect(onSortChange)
            .toHaveBeenCalledExactlyOnceWith("price-asc");

        expect(onViewChange).not.toHaveBeenCalled();

        await user.click(
            screen.getByRole("button", {
                name: "Vista listado",
            }),
        );

        expect(onViewChange)
            .toHaveBeenCalledExactlyOnceWith("list");

        expect(onSortChange).toHaveBeenCalledTimes(1);
    });
});
