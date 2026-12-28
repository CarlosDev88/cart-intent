import {
    afterEach, describe, expect, it,
} from "vitest";

import {
    cleanup, render, screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { FilterSection } from "./FilterSection";

afterEach(cleanup);

describe("FilterSection", () => {
    it("renders an expanded section", () => {
        const { container } = render(
            <FilterSection title="Departamento">
                <p>Mercado</p>
            </FilterSection>,
        );

        expect(
            container.querySelector("details"),
        ).toHaveAttribute("open");

        expect(
            screen.getByText("Mercado"),
        ).toBeVisible();
    });

    it("collapses and expands the section", async () => {
        const user = userEvent.setup();

        const { container } = render(
            <FilterSection title="Marca">
                <p>Diana</p>
            </FilterSection>,
        );

        const title = screen.getByText("Marca");
        const details = container.querySelector("details");

        await user.click(title);

        expect(details).not.toHaveAttribute("open");

        await user.click(title);

        expect(details).toHaveAttribute("open");
    });
});
