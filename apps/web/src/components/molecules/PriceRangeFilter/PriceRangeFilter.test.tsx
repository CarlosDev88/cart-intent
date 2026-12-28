import {
    afterEach, describe, expect, it, vi,
} from "vitest";

import {
    cleanup, fireEvent, render, screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { PriceRangeFilter } from "./PriceRangeFilter";

afterEach(cleanup);

const range = {
    min: 500,
    max: 50000,
};

describe("PriceRangeFilter", () => {
    it("renders two accessible range controls", () => {
        render(
            <PriceRangeFilter range={range} onApply={vi.fn()} />,
        );

        expect(
            screen.getByRole("slider", {
                name: "Precio mínimo",
            }),
        ).toBeInTheDocument();

        expect(
            screen.getByRole("slider", {
                name: "Precio máximo",
            }),
        ).toBeInTheDocument();
    });

    it("renders selected price values", () => {
        render(
            <PriceRangeFilter
                range={range}
                selectedMin={1000}
                selectedMax={20000}
                onApply={vi.fn()}
            />,
        );

        expect(
            screen.getByLabelText("Desde ($)"),
        ).toHaveValue(1000);

        expect(
            screen.getByLabelText("Hasta ($)"),
        ).toHaveValue(20000);
    });

    it("synchronizes numeric input and slider", () => {
        render(
            <PriceRangeFilter range={range} onApply={vi.fn()} />,
        );

        fireEvent.change(
            screen.getByLabelText("Desde ($)"),
            { target: { value: "2000" } },
        );

        expect(
            screen.getByRole("slider", {
                name: "Precio mínimo",
            }),
        ).toHaveValue("2000");
    });

    it("disables the apply button for invalid ranges", () => {
        render(
            <PriceRangeFilter range={range} onApply={vi.fn()} />,
        );

        fireEvent.change(
            screen.getByLabelText("Hasta ($)"),
            { target: { value: "100" } },
        );

        expect(
            screen.getByRole("button", {
                name: "Aplicar precio",
            }),
        ).toBeDisabled();

        expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    it("applies a valid price range", async () => {
        const user = userEvent.setup();
        const onApply = vi.fn();

        render(
            <PriceRangeFilter
                range={range}
                selectedMin={1000}
                selectedMax={20000}
                onApply={onApply}
            />,
        );

        await user.click(
            screen.getByRole("button", {
                name: "Aplicar precio",
            }),
        );

        expect(onApply).toHaveBeenCalledWith(1000, 20000);
    });
});
