import {
    afterEach, describe, expect, it, vi,
} from "vitest";

import {
    cleanup, render, screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { SortSelector } from "./SortSelector";

afterEach(cleanup);

describe("SortSelector", () => {
    it("renders an accessible selector", () => {
        render(
            <SortSelector value="default" onChange={vi.fn()} />,
        );

        expect(
            screen.getByRole("combobox", {
                name: "Ordenar por",
            }),
        ).toHaveValue("default");
    });

    it("renders all five sorting options", () => {
        render(
            <SortSelector value="default" onChange={vi.fn()} />,
        );

        expect(
            screen.getAllByRole("option").map(
                (option) => option.getAttribute("value"),
            ),
        ).toEqual([
            "default",
            "price-asc",
            "price-desc",
            "name-asc",
            "name-desc",
        ]);
    });

    it("reflects the controlled sorting value", () => {
        render(
            <SortSelector value="price-desc" onChange={vi.fn()} />,
        );

        expect(
            screen.getByRole("combobox"),
        ).toHaveValue("price-desc");
    });

    it.each([
        "price-asc",
        "price-desc",
        "name-asc",
        "name-desc",
    ] as const)("notifies selection of %s", async (sort) => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <SortSelector value="default" onChange={onChange} />,
        );

        await user.selectOptions(
            screen.getByRole("combobox"),
            sort,
        );

        expect(onChange).toHaveBeenCalledExactlyOnceWith(sort);
    });

    it("allows returning to default sorting", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <SortSelector value="price-desc" onChange={onChange} />,
        );

        await user.selectOptions(
            screen.getByRole("combobox"),
            "default",
        );

        expect(onChange)
            .toHaveBeenCalledExactlyOnceWith("default");
    });
});
