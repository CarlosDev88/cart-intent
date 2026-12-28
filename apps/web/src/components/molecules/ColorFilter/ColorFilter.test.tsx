import {
    afterEach, describe, expect, it, vi,
} from "vitest";

import {
    cleanup, render, screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { ColorFilter } from "./ColorFilter";

afterEach(cleanup);

const options = [
    {
        value: "#000000",
        label: "Negro",
        quantity: 15,
        selected: false,
    },
    {
        value: "#ffffff",
        label: "Blanco",
        quantity: 10,
        selected: false,
    },
];

describe("ColorFilter", () => {
    it("renders all available colors", () => {
        render(
            <ColorFilter
                options={options}
                selectedValues={[]}
                onToggle={vi.fn()}
            />,
        );

        expect(
            screen.getAllByRole("checkbox"),
        ).toHaveLength(2);
    });

    it("uses the controlled selection", () => {
        render(
            <ColorFilter
                options={options}
                selectedValues={["#000000"]}
                onToggle={vi.fn()}
            />,
        );

        expect(
            screen.getByRole("checkbox", {
                name: "Negro (15)",
            }),
        ).toBeChecked();
    });

    it("returns the color value when selected", async () => {
        const user = userEvent.setup();
        const onToggle = vi.fn();

        render(
            <ColorFilter
                options={options}
                selectedValues={[]}
                onToggle={onToggle}
            />,
        );

        await user.click(
            screen.getByRole("checkbox", {
                name: "Blanco (10)",
            }),
        );

        expect(onToggle).toHaveBeenCalledWith("#ffffff");
    });
});
