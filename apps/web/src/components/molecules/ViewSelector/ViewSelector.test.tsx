import {
    afterEach, describe, expect, it, vi,
} from "vitest";

import {
    cleanup, render, screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { ViewSelector } from "./ViewSelector";

afterEach(cleanup);

describe("ViewSelector", () => {
    it("identifies the grid view as active", () => {
        render(
            <ViewSelector value="grid" onChange={vi.fn()} />,
        );

        expect(
            screen.getByRole("button", {
                name: "Vista cuadrícula",
            }),
        ).toHaveAttribute("aria-pressed", "true");

        expect(
            screen.getByRole("button", {
                name: "Vista listado",
            }),
        ).toHaveAttribute("aria-pressed", "false");
    });

    it("identifies the list view as active", () => {
        render(
            <ViewSelector value="list" onChange={vi.fn()} />,
        );

        expect(
            screen.getByRole("button", {
                name: "Vista listado",
            }),
        ).toHaveAttribute("aria-pressed", "true");

        expect(
            screen.getByRole("button", {
                name: "Vista cuadrícula",
            }),
        ).toHaveAttribute("aria-pressed", "false");
    });

    it("notifies a list view change", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <ViewSelector value="grid" onChange={onChange} />,
        );

        await user.click(
            screen.getByRole("button", {
                name: "Vista listado",
            }),
        );

        expect(onChange)
            .toHaveBeenCalledExactlyOnceWith("list");
    });

    it("notifies a grid view change", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <ViewSelector value="list" onChange={onChange} />,
        );

        await user.click(
            screen.getByRole("button", {
                name: "Vista cuadrícula",
            }),
        );

        expect(onChange)
            .toHaveBeenCalledExactlyOnceWith("grid");
    });

    it("supports keyboard interaction", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <ViewSelector value="grid" onChange={onChange} />,
        );

        await user.tab();
        await user.tab();
        await user.keyboard("{Enter}");

        expect(onChange)
            .toHaveBeenCalledExactlyOnceWith("list");
    });
});
