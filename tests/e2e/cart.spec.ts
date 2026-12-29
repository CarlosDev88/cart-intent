import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

import {
    findSingleProduct,
    findSingleProducts,
    findVariantProduct,
    selectVariant,
    requireCartId,
    getCartId,
    cartTrigger,
    expectCounter,
    miniCart,
    productCard,
    productInformation,
    cartLine,
    openCart,
    closeCart,
    goToProductList,
    addFromList,
    fetchOrderForm,
    expectOrderForm,
    expectSubtotal,
    createCartWithQuantity,
} from "./helpers/cart.helper";

test.describe("Shopping cart", () => {
    test.describe.configure({
        timeout: 90000,
    });

    test("synchronizes PLP, MiniCart, PDP and Header", async ({ page }) => {
        const product = await findSingleProduct(page, 4);

        await goToProductList(page, product.page);

        const id = await addFromList(page, product);

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 1 },
        ]);

        await cartLine(page, product.product.id)
            .getByRole("button", {
                name: /Aumentar cantidad/,
            }).click();

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 2 },
        ]);

        await closeCart(page);

        await expect(
            productCard(page, product.product.id)
                .getByRole("spinbutton"),
        ).toHaveValue("2");

        await productCard(page, product.product.id)
            .getByRole("button", {
                name: /Aumentar cantidad/,
            }).click();

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 3 },
        ]);

        await productCard(page, product.product.id)
            .getByRole("link").click();

        await expect.poll(() => getCartId(page)).toBe(id);

        await expect(
            productInformation(page)
                .getByRole("spinbutton"),
        ).toHaveValue("3");

        await expect(
            productInformation(page).getByRole("button", {
                name: "Agregar al carrito",
            }),
        ).toHaveCount(0);

        await productInformation(page).getByRole("button", {
            name: "Disminuir cantidad",
        }).click();

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 2 },
        ]);

        await openCart(page);

        await expect(
            cartLine(page, product.product.id)
                .getByRole("spinbutton"),
        ).toHaveValue("2");

        await expectSubtotal(page, product.sku.price * 2);
    });

    test("calculates totals for multiple products and removes a single line", async ({ page }) => {
        const [first, second] =
            await findSingleProducts(page, 2, 2);

        await goToProductList(page, first!.page);

        const id = await addFromList(page, first!);

        await expectOrderForm(page, id, [
            { sku: first!.sku, quantity: 1 },
        ]);

        await cartLine(page, first!.product.id)
            .getByRole("button", {
                name: /Aumentar cantidad/,
            }).click();

        await expectOrderForm(page, id, [
            { sku: first!.sku, quantity: 2 },
        ]);

        await closeCart(page);

        await goToProductList(
            page,
            second!.page,
            id,
        );

        await addFromList(page, second!);

        await expectOrderForm(page, id, [
            { sku: first!.sku, quantity: 2 },
            { sku: second!.sku, quantity: 1 },
        ]);

        await expect(
            miniCart(page).getByRole("list", {
                name: "Productos del carrito",
            }).getByRole("listitem"),
        ).toHaveCount(2);

        await expectSubtotal(
            page,
            first!.sku.price * 2 + second!.sku.price,
        );

        await cartLine(page, first!.product.id)
            .getByRole("button", {
                name: /^Eliminar /,
            }).click();

        await expectOrderForm(page, id, [
            { sku: second!.sku, quantity: 1 },
        ]);

        await expectSubtotal(page, second!.sku.price);
    });

    test("adds the selected PDP quantity and restores the purchase button after removal", async ({ page }) => {
        const product = await findSingleProduct(page, 2);

        await page.goto(`/producto/${product.product.id}`);

        const information = productInformation(page);

        await information.getByRole("button", {
            name: "Aumentar cantidad",
        }).click();

        await expect(
            information.getByRole("spinbutton"),
        ).toHaveValue("2");

        await information.getByRole("button", {
            name: "Agregar al carrito",
        }).click();

        await expect(miniCart(page)).toBeVisible();

        const id = await requireCartId(page);

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 2 },
        ]);

        await closeCart(page);

        await information.getByRole("button", {
            name: "Disminuir cantidad",
        }).click();

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 1 },
        ]);

        await information.getByRole("button", {
            name: "Disminuir cantidad",
        }).click();

        await expectOrderForm(page, id, []);

        await expect(
            information.getByRole("button", {
                name: "Agregar al carrito",
            }),
        ).toBeEnabled();

        await expect(
            information.getByRole("spinbutton"),
        ).toHaveValue("1");

        expect(getCartId(page)).toBe(id);
    });

    test("adds independent SKU variants of the same product", async ({ page }) => {
        const variant = await findVariantProduct(page);

        await goToProductList(page, variant.page);

        await productCard(page, variant.product.id)
            .getByRole("button", {
                name: "Elegir opciones",
            }).click();

        await expect(page).toHaveURL(
            new RegExp(`/producto/${variant.product.id}$`),
        );

        expect(getCartId(page)).toBeNull();

        await selectVariant(page, variant.first);

        await productInformation(page).getByRole("button", {
            name: "Agregar al carrito",
        }).click();

        await expect(miniCart(page)).toBeVisible();

        const id = await requireCartId(page);

        await expectOrderForm(page, id, [
            { sku: variant.first, quantity: 1 },
        ]);

        await closeCart(page);

        await selectVariant(page, variant.second);

        await productInformation(page).getByRole("button", {
            name: "Agregar al carrito",
        }).click();

        await expect(miniCart(page)).toBeVisible();

        await expectOrderForm(page, id, [
            { sku: variant.first, quantity: 1 },
            { sku: variant.second, quantity: 1 },
        ]);

        await expect(
            miniCart(page).getByRole("list", {
                name: "Productos del carrito",
            }).getByRole("listitem"),
        ).toHaveCount(2);
    });

    test("recovers the same persisted cart in another browser context", async ({
        page,
        browser,
    }) => {
        const product = await findSingleProduct(page);

        await goToProductList(page, product.page);

        const id = await addFromList(page, product);

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 1 },
        ]);

        await closeCart(page);

        const sharedUrl = page.url();

        const separateContext = await browser.newContext();

        try {
            const otherPage = await separateContext.newPage();

            await otherPage.goto(sharedUrl);

            await expectCounter(otherPage, 1);

            expect(getCartId(otherPage)).toBe(id);

            await openCart(otherPage);

            await cartLine(otherPage, product.product.id)
                .getByRole("button", {
                    name: /Aumentar cantidad/,
                }).click();

            await expectCounter(otherPage, 2);

            // Esperamos la confirmacion de la persistencia
            // antes de recuperar el carrito original.

            await expect.poll(async () => {
                const persisted = await fetchOrderForm(page, id);

                return persisted.totalQuantity;
            }).toBe(2);

            await page.reload();

            expect(getCartId(page)).toBe(id);

            await expectOrderForm(page, id, [
                { sku: product.sku, quantity: 2 },
            ]);
        } finally {
            await separateContext.close();
        }
    });

    test("preserves an empty order form across reloads and reuses it", async ({ page }) => {
        const product = await findSingleProduct(page);

        await goToProductList(page, product.page);

        const id = await addFromList(page, product);

        await cartLine(page, product.product.id)
            .getByRole("button", {
                name: /^Eliminar /,
            }).click();

        await expectOrderForm(page, id, []);

        await expect(
            miniCart(page).getByText("Tu carrito está vacío"),
        ).toBeVisible();

        await closeCart(page);

        const sharedUrl = page.url();

        await page.reload();

        await expectCounter(page, 0);

        expect(page.url()).toBe(sharedUrl);
        expect(getCartId(page)).toBe(id);

        await openCart(page);

        await expect(
            miniCart(page).getByText("Tu carrito está vacío"),
        ).toBeVisible();

        await closeCart(page);

        const reusedId = await addFromList(page, product);

        expect(reusedId).toBe(id);

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 1 },
        ]);
    });

    for (const target of ["image", "name"] as const) {
        test(`navigates from cart product ${target} to the same PDP`, async ({ page }) => {
            const product = await findSingleProduct(page);

            await goToProductList(page, product.page);

            const id = await addFromList(page, product);

            const name = target === "image"
                ? `Ver detalle de ${product.product.name}`
                : product.product.name;

            await cartLine(page, product.product.id)
                .getByRole("link", {
                    name,
                    exact: true,
                }).click();

            await expect(miniCart(page)).not.toBeVisible();

            await expect.poll(() =>
                new URL(page.url()).pathname,
            ).toBe(`/producto/${product.product.id}`);

            expect(getCartId(page)).toBe(id);

            await expect(
                productInformation(page)
                    .getByRole("spinbutton"),
            ).toHaveValue("1");
        });
    }

    test("preserves the identifier through browser history and catalog navigation", async ({ page }) => {
        const product = await findSingleProduct(
            page,
            2,
            2,
        );

        await goToProductList(page, 1);
        for (
            let current = 1;
            current < product.page;
            current++
        ) {
            await page.getByRole("button", {
                name: "Siguiente",
            }).click();

            await expect.poll(() =>
                new URL(page.url()).searchParams.get("page"),
            ).toBe(String(current + 1));
        }

        const id = await addFromList(page, product);

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 1 },
        ]);

        await closeCart(page);

        await page.goBack();

        await expect.poll(() => getCartId(page)).toBe(id);

        await expectCounter(page, 1);

        await page.goForward();

        await expect.poll(() => getCartId(page)).toBe(id);

        await expectCounter(page, 1);

        await page.getByRole("link", {
            name: /CartIntent/,
        }).click();

        await expect.poll(() => getCartId(page)).toBe(id);

        await expectCounter(page, 1);
    });

    test("prevents increments above actual available stock", async ({ page }) => {
        const product = await findSingleProduct(page, 1);

        const id = await createCartWithQuantity(
            page,
            product.sku,
            product.sku.stock,
        );

        await page.goto(
            `/producto/${product.product.id}?orderFormId=${id}`,
        );

        await expectCounter(page, product.sku.stock);

        await expect(
            productInformation(page).getByRole("button", {
                name: "Aumentar cantidad",
            }),
        ).toBeDisabled();

        await openCart(page);

        await expect(
            cartLine(page, product.product.id)
                .getByRole("button", {
                    name: /Aumentar cantidad/,
                }),
        ).toBeDisabled();

        await expect(
            cartLine(page, product.product.id)
                .getByRole("spinbutton"),
        ).toHaveValue(String(product.sku.stock));

        await expectOrderForm(page, id, [
            {
                sku: product.sku,
                quantity: product.sku.stock,
            },
        ]);
    });

    test("updates quantities optimistically before the backend responds", async ({ page }) => {
        const product = await findSingleProduct(page, 2);

        await goToProductList(page, product.page);

        const id = await addFromList(page, product);

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 1 },
        ]);

        let release!: () => void;

        const pending = new Promise<void>((resolve) => {
            release = resolve;
        });

        await page.route(
            "**/api/cart/*/items/*",
            async (route) => {
                if (route.request().method() !== "PATCH") {
                    await route.continue();
                    return;
                }

                await pending;

                await route.continue();
            },
        );

        try {
            await cartLine(page, product.product.id)
                .getByRole("button", {
                    name: /Aumentar cantidad/,
                }).click();

            await expectCounter(page, 2);

            await expect(
                cartLine(page, product.product.id)
                    .getByRole("spinbutton"),
            ).toHaveValue("2");

            await expectSubtotal(
                page,
                product.sku.price * 2,
            );

            await expect(
                cartLine(page, product.product.id)
                    .getByRole("button", {
                        name: /Aumentar cantidad/,
                    }),
            ).toBeDisabled();

            // El backend todavía no ha recibido el PATCH.

            const previous = await fetchOrderForm(page, id);

            expect(previous.totalQuantity).toBe(1);
        } finally {
            release();
        }

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 2 },
        ]);
    });

    test("restores optimistic quantities and totals after an API error", async ({ page }) => {
        const product = await findSingleProduct(page, 2);

        await goToProductList(page, product.page);

        const id = await addFromList(page, product);

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 1 },
        ]);

        const endpoint = "**/api/cart/*/items/*";

        await page.route(endpoint, async (route) => {
            await route.fulfill({
                status: 409,
                contentType: "application/json",
                body: JSON.stringify({
                    error: {
                        code: "INSUFFICIENT_STOCK",
                        message: "Inventario insuficiente.",
                    },
                }),
            });
        });

        await cartLine(page, product.product.id)
            .getByRole("button", {
                name: /Aumentar cantidad/,
            }).click();

        await expect(
            miniCart(page).getByRole("alert"),
        ).toContainText("Inventario insuficiente.");

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 1 },
        ]);

        await expect(
            cartLine(page, product.product.id)
                .getByRole("spinbutton"),
        ).toHaveValue("1");

        await expectSubtotal(page, product.sku.price);

        await miniCart(page).getByRole("button", {
            name: "Cerrar mensaje de error",
        }).click();

        await page.unroute(endpoint);

        await cartLine(page, product.product.id)
            .getByRole("button", {
                name: /Aumentar cantidad/,
            }).click();

        await expectOrderForm(page, id, [
            { sku: product.sku, quantity: 2 },
        ]);
    });

    test("supports keyboard dismissal and restores focus to the cart trigger", async ({ page }) => {
        await page.goto("/");

        const trigger = cartTrigger(page);

        await trigger.focus();

        await page.keyboard.press("Enter");

        await expect(miniCart(page)).toBeVisible();

        await expect(trigger).toHaveAttribute(
            "aria-expanded",
            "true",
        );

        await expect.poll(() =>
            miniCart(page).evaluate(
                (dialog) =>
                    dialog.contains(document.activeElement),
            ),
        ).toBe(true);

        await page.keyboard.press("Escape");

        await expect(miniCart(page)).not.toBeVisible();

        await expect(trigger).toHaveAttribute(
            "aria-expanded",
            "false",
        );

        await expect(trigger).toBeFocused();
    });

    test("renders the responsive cart without horizontal overflow", async ({ page }) => {
        const product = await findSingleProduct(page);

        await goToProductList(page, product.page);

        await addFromList(page, product);

        const dialog = miniCart(page);

        const viewport = page.viewportSize();

        if (!viewport) {
            throw new Error("Missing viewport.");
        }

        const box = await dialog.boundingBox();

        if (!box) {
            throw new Error("Missing dialog bounding box.");
        }

        expect(box.width).toBeLessThanOrEqual(
            viewport.width + 1,
        );

        expect(Math.abs(
            box.x + box.width - viewport.width,
        )).toBeLessThanOrEqual(3);

        if (viewport.width < 768) {
            expect(box.width).toBeGreaterThanOrEqual(
                viewport.width - 3,
            );
        } else {
            expect(box.width).toBeLessThanOrEqual(470);
        }

        expect(
            await dialog.evaluate(
                (element) =>
                    element.scrollWidth <=
                    element.clientWidth + 1,
            ),
        ).toBe(true);

        await expect(dialog.getByRole("button", {
            name: "Seguir comprando",
        })).toBeInViewport();

        const orderFormId = new URL(
            page.url(),
        ).searchParams.get("orderFormId");

        expect(orderFormId).not.toBeNull();

        const recommendationResponse = await page.request.get(
            `/api/recommendations?orderFormId=${orderFormId}`,
        );

        expect(recommendationResponse.ok()).toBe(true);

        const recommendationData = await recommendationResponse.json() as {
            recommendations: unknown[];
        };

        const complementaryProducts = dialog.getByRole("list", {
            name: "Productos complementarios",
        });

        await expect(
            dialog.getByText("Cargando recomendaciones"),
        ).toHaveCount(0);

        if (recommendationData.recommendations.length > 0) {
            await expect(complementaryProducts).toBeVisible();
        } else {
            await expect(complementaryProducts).toHaveCount(0);
        }
    });

    test("has no WCAG A or AA violations in empty and populated cart states", async ({ page }) => {
        const product = await findSingleProduct(page);

        await goToProductList(page, product.page);

        await openCart(page);

        const empty = await new AxeBuilder({ page })
            .include("dialog")
            .withTags([
                "wcag2a",
                "wcag2aa",
                "wcag21a",
                "wcag21aa",
            ])
            .analyze();

        expect(empty.violations).toEqual([]);

        await closeCart(page);

        await addFromList(page, product);

        const populated = await new AxeBuilder({ page })
            .include("dialog")
            .withTags([
                "wcag2a",
                "wcag2aa",
                "wcag21a",
                "wcag21aa",
            ])
            .analyze();

        expect(populated.violations).toEqual([]);
    });
});
