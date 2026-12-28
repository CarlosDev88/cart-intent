import {
    afterEach, describe, expect, it, vi,
} from "vitest";

import {
    cleanup, render, screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { filterFixtures } from "../../../test/fixtures/filters.fixture";

import { FilterSidebar } from "./FilterSidebar";

afterEach(cleanup);

describe("FilterSidebar", () => {
    it("renders the filters provided by the backend", () => {
        render(
            <FilterSidebar
                availableFilters={filterFixtures}
                filters={{}}
                onChange={vi.fn()}
                onClear={vi.fn()}
            />,
        );

        expect(screen.getByText("Departamento")).toBeVisible();
        expect(screen.getByText("Marca")).toBeVisible();
        expect(screen.getByText("Color")).toBeVisible();
        expect(screen.getByText("Precio")).toBeVisible();
    });

    it("renders a single title", () => {
        render(
            <FilterSidebar
                availableFilters={filterFixtures}
                filters={{}}
                onChange={vi.fn()}
                onClear={vi.fn()}
            />,
        );

        expect(
            screen.getAllByRole("heading", {
                name: "Filtrado por",
            }),
        ).toHaveLength(1);
    });

    it("hides the title inside the drawer", () => {
        render(
            <FilterSidebar
                availableFilters={filterFixtures}
                filters={{}}
                showTitle={false}
                onChange={vi.fn()}
                onClear={vi.fn()}
            />,
        );

        expect(
            screen.queryByRole("heading", {
                name: "Filtrado por",
            }),
        ).not.toBeInTheDocument();
    });

    it("does not display unavailable filter definitions", () => {
        render(
            <FilterSidebar
                availableFilters={[]}
                filters={{}}
                onChange={vi.fn()}
                onClear={vi.fn()}
            />,
        );

        expect(
            screen.queryByText("Color"),
        ).not.toBeInTheDocument();
    });

    it("notifies changes to selected options", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <FilterSidebar
                availableFilters={filterFixtures}
                filters={{}}
                onChange={onChange}
                onClear={vi.fn()}
            />,
        );

        await user.click(
            screen.getByRole("checkbox", {
                name: "Diana (10)",
            }),
        );

        expect(onChange).toHaveBeenCalledWith({
            brand: ["diana"],
        });
    });

    it("allows clearing active filters", async () => {
        const user = userEvent.setup();
        const onClear = vi.fn();

        render(
            <FilterSidebar
                availableFilters={filterFixtures}
                filters={{ brand: ["diana"] }}
                onChange={vi.fn()}
                onClear={onClear}
            />,
        );

        await user.click(
            screen.getByRole("button", {
                name: "Limpiar filtros",
            }),
        );

        expect(onClear).toHaveBeenCalledOnce();
    });
});
