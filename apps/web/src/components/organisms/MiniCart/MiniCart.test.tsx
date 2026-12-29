import type { ReactNode } from "react";

import {
    cleanup,
    fireEvent,
    render,
    screen,
    within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
} from "vitest";

import { MiniCart } from "./MiniCart";

import {
    CartContext,
    type CartContextValue,
} from "../../../contexts/cart.context";

import {
    createCartItem,
    createOrderForm,
    orderFormId,
    skuId,
    otherSkuId,
} from "../../../test/fixtures/cart.fixture";

import {
    createCartContext,
} from "../../../test/fixtures/cart-context.fixture";

// jsdom no reproduce completamente el comportamiento
// modal nativo del navegador. Simulamos solo su apertura
// y cierre, dejando teclado y foco real para Playwright.

const dialogPrototype = HTMLDialogElement.prototype;

const originalShowModal = Object.getOwnPropertyDescriptor(
    dialogPrototype,
    "showModal",
);

const originalClose = Object.getOwnPropertyDescriptor(
    dialogPrototype,
    "close",
);

beforeEach(() => {
    Object.defineProperty(dialogPrototype, "showModal", {
        configurable: true,
        writable: true,
        value: function (this: HTMLDialogElement) {
            this.setAttribute("open", "");
        },
    });

    Object.defineProperty(dialogPrototype, "close", {
        configurable: true,
        writable: true,
        value: function (this: HTMLDialogElement) {
            this.removeAttribute("open");
        },
    });
});

afterEach(() => {
    cleanup();

    if (originalShowModal) {
        Object.defineProperty(
            dialogPrototype,
            "showModal",
            originalShowModal,
        );
    } else {
        Reflect.deleteProperty(dialogPrototype, "showModal");
    }

    if (originalClose) {
        Object.defineProperty(
            dialogPrototype,
            "close",
            originalClose,
        );
    } else {
        Reflect.deleteProperty(dialogPrototype, "close");
    }
});

function setup(
    overrides: Partial<CartContextValue> = {},
    recommendations?: ReactNode,
) {
    const context = createCartContext({
        isOpen: true,
        ...overrides,
    });

    const result = render(
        <MemoryRouter
            initialEntries={[`/?orderFormId=${orderFormId}`]}
        >
            <CartContext.Provider value={context}>
                <MiniCart recommendations={recommendations} />
            </CartContext.Provider>
        </MemoryRouter>,
    );

    return {
        ...result,
        context,
        user: userEvent.setup(),
    };
}

describe("MiniCart", () => {
    it("remains closed when the cart is not open", () => {
        const { container } = setup({ isOpen: false });

        expect(
            container.querySelector("dialog"),
        ).not.toHaveAttribute("open");
    });

    it("opens an accessible dialog with its own title", () => {
        setup();

        expect(
            screen.getByRole("dialog", {
                name: "Tu carrito",
            }),
        ).toHaveAttribute("open");
    });

    it("displays the empty cart state", () => {
        setup();

        expect(
            screen.getByText("Tu carrito está vacío"),
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("list", {
                name: "Productos del carrito",
            }),
        ).not.toBeInTheDocument();
    });

    it("displays the loading state", () => {
        setup({
            orderFormId,
            isLoading: true,
        });

        expect(
            screen.getByText("Cargando carrito"),
        ).toBeInTheDocument();
    });

    it("provides error recovery when loading fails", async () => {
        const { user, context } = setup({
            orderFormId,
            hasLoadError: true,
        });

        expect(
            screen.getByText("No pudimos cargar el carrito"),
        ).toBeInTheDocument();

        await user.click(
            screen.getByRole("button", {
                name: "Reintentar",
            }),
        );

        expect(context.refreshCart).toHaveBeenCalledTimes(1);
    });

    it("renders all cart items and commercial totals", () => {
        setup({
            orderFormId,
            orderForm: createOrderForm({
                items: [
                    createCartItem(),
                    createCartItem({
                        skuId: otherSkuId,
                        name: "Aceite Diana",
                        quantity: 3,
                        price: 2000,
                    }),
                ],
            }),
        });

        const list = screen.getByRole("list", {
            name: "Productos del carrito",
        });

        expect(
            within(list).getAllByRole("listitem"),
        ).toHaveLength(2);

        expect(screen.getByText("5", { exact: true }))
            .toBeInTheDocument();

        expect(
            screen.getByText(/16[.,\s]?000/),
        ).toBeInTheDocument();
    });

    it("requests quantity updates for the correct SKU", async () => {
        const { user, context } = setup({
            orderFormId,
            orderForm: createOrderForm({
                items: [createCartItem()],
            }),
        });

        await user.click(
            screen.getByRole("button", {
                name: "Aumentar cantidad de arroz diana, presentación 1000 g",
            }),
        );

        expect(context.setQuantity).toHaveBeenCalledWith(
            skuId,
            3,
        );
    });

    it("requests item deletion using quantity zero", async () => {
        const { user, context } = setup({
            orderFormId,
            orderForm: createOrderForm({
                items: [createCartItem()],
            }),
        });

        await user.click(
            screen.getByRole("button", {
                name: "Eliminar Arroz Diana, Presentación 1000 g",
            }),
        );

        expect(context.setQuantity).toHaveBeenCalledWith(
            skuId,
            0,
        );
    });

    it("disables item mutations while an update is pending", () => {
        setup({
            orderFormId,
            isMutating: true,
            orderForm: createOrderForm({
                items: [createCartItem()],
            }),
        });

        const list = screen.getByRole("list", {
            name: "Productos del carrito",
        });

        for (const button of within(list).getAllByRole("button")) {
            expect(button).toBeDisabled();
        }

        expect(
            within(list).getByRole("spinbutton"),
        ).toBeDisabled();
    });

    it("announces mutation errors and allows dismissing them", async () => {
        const { user, context } = setup({
            error: "Inventario insuficiente.",
        });

        expect(
            screen.getByRole("alert"),
        ).toHaveTextContent("Inventario insuficiente.");

        await user.click(
            screen.getByRole("button", {
                name: "Cerrar mensaje de error",
            }),
        );

        expect(context.clearError).toHaveBeenCalledTimes(1);
    });

    it("reports changes in product availability", () => {
        setup({
            orderFormId,
            orderForm: createOrderForm({
                items: [
                    createCartItem({ available: false }),
                ],
            }),
        });

        expect(
            screen.getByText(
                "Algunos productos presentan cambios de disponibilidad.",
            ),
        ).toBeInTheDocument();

        expect(
            screen.getByText("Subtotal estimado"),
        ).toBeInTheDocument();
    });

    it("reserves a recommendations section for a populated cart", () => {
        setup({
            orderFormId,
            orderForm: createOrderForm({
                items: [createCartItem()],
            }),
        });

        const section = screen.getByRole("region", {
            name: "Recomendaciones",
        });

        expect(
            within(section).getByText(
                "Recomendaciones próximamente.",
            ),
        ).toBeInTheDocument();
    });

    it("supports injecting recommendation content", () => {
        setup({
            orderFormId,
            orderForm: createOrderForm({
                items: [createCartItem()],
            }),
        }, <p>Producto complementario</p>);

        expect(
            screen.getByText("Producto complementario"),
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Recomendaciones próximamente."),
        ).not.toBeInTheDocument();
    });

    it.each([
        "Cerrar carrito",
        "Seguir comprando",
    ])("requests closing through %s", async (name) => {
        const { user, context } = setup();

        await user.click(
            screen.getByRole("button", { name }),
        );

        expect(context.closeCart).toHaveBeenCalledTimes(1);
    });

    it("handles the native dialog cancellation event", () => {
        const { context } = setup();

        const dialog = screen.getByRole("dialog");

        const event = new Event("cancel", {
            cancelable: true,
        });

        fireEvent(dialog, event);

        expect(context.closeCart).toHaveBeenCalledTimes(1);
        expect(event.defaultPrevented).toBe(true);
    });

    it("restores page scrolling when the modal unmounts", () => {
        const previous = document.body.style.overflow;
        const { unmount } = setup();

        expect(document.body.style.overflow).toBe("hidden");

        unmount();

        expect(document.body.style.overflow).toBe(previous);
    });
});
