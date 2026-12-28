import {
    afterEach, describe, expect, it, vi,
} from "vitest";

import {
    cleanup, render, screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { brandOption } from "../../../test/fixtures/filters.fixture";

import { FilterOption } from "./FilterOption";

afterEach(cleanup);

describe("FilterOption", () => {
    it("renders the option label and product count", () => {
        render(
            <FilterOption
                option={brandOption}
                selected={false}
                onToggle={vi.fn()}
            />,
        );

        expect(
            screen.getByRole("checkbox", {
                name: "Diana (10)",
            }),
        ).toBeInTheDocument();
    });

    it("reflects the controlled selected state", () => {
        render(
            <FilterOption
                option={brandOption}
                selected
                onToggle={vi.fn()}
            />,
        );

        expect(screen.getByRole("checkbox")).toBeChecked();
    });

    it("notifies the selected option value", async () => {
        const user = userEvent.setup();
        const onToggle = vi.fn();

        render(
            <FilterOption
                option={brandOption}
                selected={false}
                onToggle={onToggle}
            />,
        );

        await user.click(screen.getByRole("checkbox"));

        expect(onToggle).toHaveBeenCalledWith("diana");
    });

    it("disables unselected options without results", () => {
        render(
            <FilterOption
                option={{ ...brandOption, quantity: 0 }}
                selected={false}
                onToggle={vi.fn()}
            />,
        );

        expect(screen.getByRole("checkbox")).toBeDisabled();
    });

    it("allows removing selected options with zero results", () => {
        render(
            <FilterOption
                option={{ ...brandOption, quantity: 0 }}
                selected
                onToggle={vi.fn()}
            />,
        );

        expect(screen.getByRole("checkbox")).toBeEnabled();
    });
});
