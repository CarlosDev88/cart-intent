import {
    describe,
    expect,
    it,
} from "vitest";

import {
    fireEvent,
    render,
    screen,
    within,
} from "@testing-library/react";

import { MemoryRouter } from "react-router-dom";

import {
    CartContext,
    type CartContextValue,
} from "../../../contexts/cart.context";

import {
    createCartContext,
} from "../../../test/fixtures/cart-context.fixture";

import {
    installDialogMock,
} from "../../../test/fixtures/share-dialog.fixture";

import { ShareButton } from "./ShareButton";

installDialogMock();

const orderFormId =
    "11111111-1111-4111-8111-111111111111";

function setup(
    overrides: Partial<CartContextValue> = {},
) {
    const context = createCartContext({
        orderFormId: null,
        isLoading: false,
        isMutating: false,
        ...overrides,
    });

    return render(
        <MemoryRouter
            initialEntries={[
                "/?dept=supermercado&page=2&view=list",
            ]}
        >
            <CartContext.Provider value={context}>
                <ShareButton />
            </CartContext.Provider>
        </MemoryRouter>,
    );
}

describe("ShareButton", () => {
    it("opens and closes the sharing dialog and restores focus", () => {
        setup();

        const trigger = screen.getByRole("button", {
            name: "Compartir",
        });

        expect(trigger).toHaveAttribute(
            "aria-haspopup",
            "dialog",
        );

        expect(trigger).toHaveAttribute(
            "aria-expanded",
            "false",
        );

        trigger.focus();

        fireEvent.click(trigger);

        expect(trigger).toHaveAttribute(
            "aria-expanded",
            "true",
        );

        const dialog = screen.getByRole("dialog", {
            name: "Compartir búsqueda",
        });

        expect(dialog).toBeVisible();

        fireEvent.click(
            within(dialog).getByRole("button", {
                name: "Cerrar",
            }),
        );

        expect(
            screen.queryByRole("dialog"),
        ).not.toBeInTheDocument();

        expect(trigger).toHaveAttribute(
            "aria-expanded",
            "false",
        );

        expect(trigger).toHaveFocus();
    });

    it("passes the current catalog context and cart to the dialog", () => {
        setup({
            orderFormId,
        });

        fireEvent.click(
            screen.getByRole("button", {
                name: "Compartir",
            }),
        );

        const dialog = within(
            screen.getByRole("dialog"),
        );

        const input = dialog.getByRole("textbox", {
            name: "Enlace de la búsqueda",
        }) as HTMLInputElement;

        const url = new URL(input.value);

        expect(url.searchParams.get("dept")).toBe("supermercado");
        expect(url.searchParams.get("page")).toBe("2");
        expect(url.searchParams.get("view")).toBe("list");

        expect(
            url.searchParams.get("orderFormId"),
        ).toBe(orderFormId);

        expect(
            dialog.getByText(/cualquier persona/i),
        ).toBeVisible();
    });

    it.each([
        { isLoading: true },
        { isMutating: true },
    ])("disables sharing while the cart is busy: %o", (state) => {
        setup(state);

        const trigger = screen.getByRole("button", {
            name: "Compartir",
        });

        expect(trigger).toBeDisabled();

        fireEvent.click(trigger);

        expect(
            screen.queryByRole("dialog"),
        ).not.toBeInTheDocument();
    });
});
