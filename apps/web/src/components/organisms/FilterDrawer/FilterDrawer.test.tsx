import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    cleanup, render, screen, within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { filterFixtures } from "../../../test/fixtures/filters.fixture";

import { FilterDrawer } from "./FilterDrawer";

const prototype = HTMLDialogElement.prototype;

const originalShowModal = Object.getOwnPropertyDescriptor(
    prototype,
    "showModal",
);

const originalClose = Object.getOwnPropertyDescriptor(
    prototype,
    "close",
);

// Simulamos el comportamiento mínimo del diálogo nativo.
// El foco, Escape y la interacción real se comprueban en Playwright.

beforeEach(() => {
    Object.defineProperty(prototype, "showModal", {
        configurable: true,
        value: function (this: HTMLDialogElement) {
            this.setAttribute("open", "");
        },
    });

    Object.defineProperty(prototype, "close", {
        configurable: true,
        value: function (this: HTMLDialogElement) {
            this.removeAttribute("open");
        },
    });
});

afterEach(() => {
    cleanup();

    if (originalShowModal) {
        Object.defineProperty(
            prototype,
            "showModal",
            originalShowModal,
        );
    } else {
        Reflect.deleteProperty(prototype, "showModal");
    }

    if (originalClose) {
        Object.defineProperty(
            prototype,
            "close",
            originalClose,
        );
    } else {
        Reflect.deleteProperty(prototype, "close");
    }
});

describe("FilterDrawer", () => {
    it("opens the filter dialog", async () => {
        const user = userEvent.setup();

        render(
            <FilterDrawer
                availableFilters={filterFixtures}
                filters={{}}
                onApply={vi.fn()}
            />,
        );

        await user.click(
            screen.getByRole("button", {
                name: "Filtrar",
            }),
        );

        expect(
            screen.getByRole("dialog"),
        ).toBeVisible();
    });

    it("closes without applying changes", async () => {
        const user = userEvent.setup();
        const onApply = vi.fn();

        render(
            <FilterDrawer
                availableFilters={filterFixtures}
                filters={{}}
                onApply={onApply}
            />,
        );

        await user.click(
            screen.getByRole("button", {
                name: "Filtrar",
            }),
        );

        const dialog = screen.getByRole("dialog");

        await user.click(
            within(dialog).getByRole("checkbox", {
                name: "Mercado (80)",
            }),
        );

        await user.click(
            within(dialog).getByRole("button", {
                name: "Cerrar filtros",
            }),
        );

        expect(onApply).not.toHaveBeenCalled();
        expect(dialog).not.toHaveAttribute("open");
    });

    it("applies the draft and closes the dialog", async () => {
        const user = userEvent.setup();
        const onApply = vi.fn().mockReturnValue(true);

        render(
            <FilterDrawer
                availableFilters={filterFixtures}
                filters={{}}
                onApply={onApply}
            />,
        );

        await user.click(
            screen.getByRole("button", {
                name: "Filtrar",
            }),
        );

        const dialog = screen.getByRole("dialog");

        await user.click(
            within(dialog).getByRole("checkbox", {
                name: "Mercado (80)",
            }),
        );

        expect(onApply).not.toHaveBeenCalled();

        await user.click(
            within(dialog).getByRole("button", {
                name: "Filtrar",
            }),
        );

        expect(onApply).toHaveBeenCalledWith({
            dept: "mercado",
            category: undefined,
        });

        expect(dialog).not.toHaveAttribute("open");
    });

    it("clears filters immediately without pressing apply", async () => {
        const user = userEvent.setup();
        const onApply = vi.fn().mockReturnValue(true);

        render(
            <FilterDrawer
                availableFilters={filterFixtures}
                filters={{ dept: "mercado" }}
                onApply={onApply}
            />,
        );

        await user.click(
            screen.getByRole("button", {
                name: "Filtrar",
            }),
        );

        const dialog = screen.getByRole("dialog");

        await user.click(
            within(dialog).getByRole("button", {
                name: "Limpiar filtros",
            }),
        );

        expect(onApply).toHaveBeenCalledWith({});

        expect(
            within(dialog).getByRole("checkbox", {
                name: "Mercado (80)",
            }),
        ).not.toBeChecked();

        expect(dialog).toHaveAttribute("open");
    });
});
