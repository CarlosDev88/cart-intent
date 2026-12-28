import { afterEach, describe, expect, it, vi } from "vitest";

import {
    cleanup,
    render,
    screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { Pagination } from "./Pagination";

afterEach(cleanup);

describe("Pagination", () => {
    it("displays the current and total pages", () => {
        render(
            <Pagination
                page={3}
                totalPages={25}
                onPageChange={vi.fn()}
            />,
        );

        expect(
            screen.getByText("Página 3 de 25"),
        ).toBeInTheDocument();
    });

    it("requests the next page", async () => {
        const user = userEvent.setup();
        const onPageChange = vi.fn();

        render(
            <Pagination
                page={3}
                totalPages={25}
                onPageChange={onPageChange}
            />,
        );

        await user.click(
            screen.getByRole("button", {
                name: "Siguiente",
            }),
        );

        expect(onPageChange).toHaveBeenCalledWith(4);
    });

    it("requests the previous page", async () => {
        const user = userEvent.setup();
        const onPageChange = vi.fn();

        render(
            <Pagination
                page={3}
                totalPages={25}
                onPageChange={onPageChange}
            />,
        );

        await user.click(
            screen.getByRole("button", {
                name: "Anterior",
            }),
        );

        expect(onPageChange).toHaveBeenCalledWith(2);
    });

    it("disables the previous button on the first page", () => {
        render(
            <Pagination
                page={1}
                totalPages={25}
                onPageChange={vi.fn()}
            />,
        );

        expect(
            screen.getByRole("button", {
                name: "Anterior",
            }),
        ).toBeDisabled();
    });

    it("disables the next button on the last page", () => {
        render(
            <Pagination
                page={25}
                totalPages={25}
                onPageChange={vi.fn()}
            />,
        );

        expect(
            screen.getByRole("button", {
                name: "Siguiente",
            }),
        ).toBeDisabled();
    });

    it.each([0, 1])(
        "hides pagination when there are %s pages",
        (totalPages) => {
            render(
                <Pagination
                    page={1}
                    totalPages={totalPages}
                    onPageChange={vi.fn()}
                />,
            );

            expect(
                screen.queryByRole("navigation"),
            ).not.toBeInTheDocument();
        },
    );

    it("supports keyboard navigation", async () => {
        const user = userEvent.setup();
        const onPageChange = vi.fn();

        render(
            <Pagination
                page={2}
                totalPages={25}
                onPageChange={onPageChange}
            />,
        );

        await user.tab();

        expect(
            screen.getByRole("button", {
                name: "Anterior",
            }),
        ).toHaveFocus();

        await user.tab();
        await user.keyboard("{Enter}");

        expect(onPageChange).toHaveBeenCalledWith(3);
    });
});
