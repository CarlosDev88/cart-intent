import {
    expect,
    test,
    type Page,
    type Browser,
} from "@playwright/test";

import AxeBuilder from "@axe-core/playwright";

import {
    getCatalog,
} from "./helpers/catalog.helper";

interface CartItem {
    skuId: string;
    productId: string;
    name: string;
    quantity: number;
}

interface OrderForm {
    orderFormId: string;
    totalQuantity: number;
    items: CartItem[];
}

interface Product {
    id: string;
    name: string;
    available: boolean;
    skuCount: number;
    defaultSkuId: string | null;
}

interface RecommendationResponse {
    recommendations: {
        product: Product;
        reasonLabel: string;
    }[];
}

function shareTrigger(page: Page) {
    return page.getByRole("button", {
        name: "Compartir",
        exact: true,
    });
}

function shareDialog(page: Page) {
    return page.getByRole("dialog", {
        name: "Compartir búsqueda",
    });
}

function shareInput(page: Page) {
    return shareDialog(page).getByRole("textbox", {
        name: "Enlace de la búsqueda",
    });
}

function cartTrigger(page: Page) {
    return page.locator("#cart-trigger");
}

function miniCart(page: Page) {
    return page.getByRole("dialog", {
        name: "Tu carrito",
    });
}

function cartItems(page: Page) {
    return miniCart(page).getByRole("list", {
        name: "Productos del carrito",
    });
}

async function expectCounter(
    page: Page,
    quantity: number,
) {
    await expect(cartTrigger(page)).toHaveAttribute(
        "aria-label",
        `Carrito, ${quantity} unidades`,
    );
}

async function captureShareUrl(
    page: Page,
): Promise<string> {
    await shareTrigger(page).click();

    await expect(
        shareDialog(page),
    ).toBeVisible();

    const url = await shareInput(page).inputValue();

    await shareDialog(page).getByRole("button", {
        name: "Cerrar",
        exact: true,
    }).click();

    await expect(
        shareDialog(page),
    ).not.toBeVisible();

    return url;
}

async function createCart(
    page: Page,
): Promise<OrderForm> {
    const response = await page.request.post(
        "/api/cart",
    );

    expect(response.ok()).toBeTruthy();

    return await response.json() as OrderForm;
}

async function getCart(
    page: Page,
    orderFormId: string,
): Promise<OrderForm> {
    const response = await page.request.get(
        `/api/cart/${orderFormId}`,
    );

    expect(response.ok()).toBeTruthy();

    return await response.json() as OrderForm;
}

async function setQuantity(
    page: Page,
    orderFormId: string,
    skuId: string,
    quantity: number,
): Promise<OrderForm> {
    const response = await page.request.patch(
        `/api/cart/${orderFormId}/items/${skuId}`,
        {
            data: {
                quantity,
            },
        },
    );

    expect(response.ok()).toBeTruthy();

    return await response.json() as OrderForm;
}

async function getRecommendations(
    page: Page,
    context: {
        orderFormId: string;
        productId?: string;
    },
): Promise<RecommendationResponse> {
    const params = new URLSearchParams({
        orderFormId: context.orderFormId,
    });

    if (context.productId) {
        params.set(
            "productId",
            context.productId,
        );
    }

    const response = await page.request.get(
        `/api/recommendations?${params.toString()}`,
    );

    expect(response.ok()).toBeTruthy();

    return await response.json() as RecommendationResponse;
}

// Buscamos un producto real del catálogo que sabemos
// que tiene complementos comerciales configurados.
//
// No utilizamos identificadores UUID fijos.

async function findComplementaryProduct(
    page: Page,
): Promise<Product & { defaultSkuId: string }> {
    for (let currentPage = 1; currentPage <= 25; currentPage++) {
        const response = await page.request.get(
            `/api/products?page=${currentPage}`,
        );

        expect(response.ok()).toBeTruthy();

        const catalog = await response.json() as {
            products: Product[];
            totalPages: number;
        };

        const product = catalog.products.find(
            (item) =>
                /avena en hojuelas fit graan 400/i.test(item.name) &&
                item.available &&
                item.skuCount === 1,
        );

        if (product?.defaultSkuId) {
            return {
                ...product,
                defaultSkuId: product.defaultSkuId,
            };
        }

        if (currentPage >= catalog.totalPages) {
            break;
        }
    }

    throw new Error(
        "The catalog does not contain the expected complementary product.",
    );
}

// Seleccionamos filtros comerciales que produzcan al
// menos dos páginas de resultados, sin depender de
// cantidades ni identificadores fijos.

async function findCatalogContext(
    page: Page,
): Promise<Record<string, string>> {
    const catalog = await getCatalog(page);

    const departments = catalog.filters.find(
        (filter) => filter.key === "dept",
    )?.values ?? [];

    for (const department of departments) {
        if (department.quantity <= 20) {
            continue;
        }

        const filtered = await getCatalog(page, {
            dept: department.value,
        });

        const categories = filtered.filters.find(
            (filter) => filter.key === "category",
        )?.values ?? [];

        for (const category of categories) {
            if (category.quantity <= 20) {
                continue;
            }

            const query = {
                dept: department.value,
                category: category.value,
                page: "2",
                sort: "price-desc",
            };

            const result = await getCatalog(
                page,
                query,
            );

            if (
                result.totalPages >= 2 &&
                result.products.length > 0
            ) {
                return query;
            }
        }
    }

    throw new Error(
        "No department and category with multiple pages were found.",
    );
}

// Comparamos los productos y su orden contra el backend.
// Ignoramos exclusivamente el query string de cada link,
// porque puede contener el identificador del carrito.

async function expectCatalogContext(
    page: Page,
    query: Record<string, string>,
) {
    const catalog = await getCatalog(page, query);

    await expect(
        page.getByText(
            `${catalog.total} resultados`,
            { exact: true },
        ),
    ).toBeVisible();

    const links = page.getByRole("list", {
        name: "Listado de productos",
    }).getByRole("link");

    await expect(links).toHaveCount(
        catalog.products.length,
    );

    await expect.poll(async () => {
        return links.evaluateAll((elements) =>
            elements.map((element) =>
                new URL(
                    element.getAttribute("href") ?? "",
                    window.location.origin,
                ).pathname,
            ),
        );
    }).toEqual(
        catalog.products.map(
            (product) => `/producto/${product.id}`,
        ),
    );

    await expect(
        page.getByRole("combobox", {
            name: "Ordenar por",
        }),
    ).toHaveValue(query.sort);

    await expect(
        page.getByRole("button", {
            name: "Vista listado",
        }),
    ).toHaveAttribute(
        "aria-pressed",
        "true",
    );

    await expect(
        page.getByText(
            `Página ${query.page} de ${catalog.totalPages}`,
            { exact: true },
        ),
    ).toBeVisible();
}

// Abrimos un contexto independiente, sin compartir
// caché, cookies ni almacenamiento del emisor.

async function openRecipient(
    browser: Browser,
    sender: Page,
    url: string,
) {
    const context = await browser.newContext({
        baseURL: new URL(url).origin,
        viewport: sender.viewportSize() ?? {
            width: 1440,
            height: 900,
        },
    });

    const recipient = await context.newPage();

    return {
        context,
        recipient,
    };
}

test.describe("Shared catalog context", () => {
    test("restores filters, pagination, sorting and view in another browser context", async ({
        page,
        browser,
    }) => {
        const query = await findCatalogContext(page);

        const params = new URLSearchParams({
            ...query,
            view: "list",
        });

        await page.goto(`/?${params.toString()}`);

        await expectCatalogContext(
            page,
            query,
        );

        const sharedUrl = await captureShareUrl(page);
        const url = new URL(sharedUrl);

        for (const [key, value] of params.entries()) {
            expect(
                url.searchParams.get(key),
            ).toBe(value);
        }

        expect(
            url.searchParams.has("orderFormId"),
        ).toBe(false);

        const { context, recipient } =
            await openRecipient(
                browser,
                page,
                sharedUrl,
            );

        try {
            await recipient.goto(sharedUrl);

            await expectCatalogContext(
                recipient,
                query,
            );

            for (const [key, value] of params.entries()) {
                expect(
                    new URL(recipient.url()).searchParams.get(key),
                ).toBe(value);
            }

            await expectCounter(recipient, 0);

            expect(
                new URL(recipient.url()).searchParams.has("orderFormId"),
            ).toBe(false);
        } finally {
            await context.close();
        }
    });

    test("restores the shared cart and contextual recommendations in another browser context", async ({
        page,
        browser,
    }) => {
        const product =
            await findComplementaryProduct(page);

        const cart = await createCart(page);

        await setQuantity(
            page,
            cart.orderFormId,
            product.defaultSkuId,
            1,
        );

        const recommendations =
            await getRecommendations(page, {
                orderFormId: cart.orderFormId,
            });

        expect(
            recommendations.recommendations.length,
        ).toBeGreaterThan(0);

        const complement = recommendations.recommendations.find(
            ({ product: candidate }) =>
                candidate.available &&
                candidate.skuCount === 1 &&
                candidate.defaultSkuId !== null,
        );

        if (!complement) {
            throw new Error(
                "No directly purchasable recommendation was found.",
            );
        }

        await page.goto(
            `/?orderFormId=${cart.orderFormId}&page=2&view=list`,
        );

        await expectCounter(page, 1);

        const sharedUrl = await captureShareUrl(page);

        expect(
            new URL(sharedUrl).searchParams.get("orderFormId"),
        ).toBe(cart.orderFormId);

        const { context, recipient } =
            await openRecipient(
                browser,
                page,
                sharedUrl,
            );

        try {
            await recipient.goto(sharedUrl);

            await expectCounter(recipient, 1);

            await cartTrigger(recipient).click();

            await expect(
                miniCart(recipient),
            ).toBeVisible();

            await expect(
                cartItems(recipient).getByRole("heading", {
                    name: product.name,
                    exact: true,
                }),
            ).toBeVisible();

            const shelf = miniCart(recipient).getByRole("list", {
                name: "Productos complementarios",
            });

            await expect(shelf).toBeVisible();

            await expect(
                shelf.getByRole("link", {
                    name: complement.product.name,
                    exact: true,
                }),
            ).toBeAttached();

            // Comprobamos también las recomendaciones de
            // la PDP conservando el carrito compartido.

            const pdpRecommendations =
                await getRecommendations(recipient, {
                    orderFormId: cart.orderFormId,
                    productId: product.id,
                });

            expect(
                pdpRecommendations.recommendations.length,
            ).toBeGreaterThan(0);

            await cartItems(recipient).getByRole("link", {
                name: product.name,
                exact: true,
            }).click();

            await expect(
                recipient.getByRole("heading", {
                    level: 1,
                    name: product.name,
                    exact: true,
                }),
            ).toBeVisible();

            expect(
                new URL(recipient.url()).searchParams.get("orderFormId"),
            ).toBe(cart.orderFormId);

            const pdpShelf = recipient.getByRole("list", {
                name: "Productos complementarios",
            });

            await expect(pdpShelf).toBeVisible();

            await expect(
                pdpShelf.getByRole("listitem"),
            ).toHaveCount(
                pdpRecommendations.recommendations.length,
            );

            // Agregamos un complemento desde el minicart
            // del navegador receptor.

            await cartTrigger(recipient).click();

            await miniCart(recipient).getByRole("button", {
                name: `Agregar ${complement.product.name} al carrito`,
                exact: true,
            }).click();

            await expectCounter(recipient, 2);

            // Esperamos la confirmación del backend, no
            // solamente la actualización optimista.

            await expect.poll(async () => {
                const persisted = await getCart(
                    recipient,
                    cart.orderFormId,
                );

                return persisted.totalQuantity;
            }).toBe(2);

            const persisted = await getCart(
                recipient,
                cart.orderFormId,
            );

            expect(
                persisted.items.some(
                    (item) =>
                        item.productId === complement.product.id &&
                        item.quantity === 1,
                ),
            ).toBe(true);

            // El navegador original recupera las
            // modificaciones hechas por el receptor.

            await page.reload();

            await expectCounter(page, 2);

            expect(
                new URL(page.url()).searchParams.get("orderFormId"),
            ).toBe(cart.orderFormId);

        } finally {
            await context.close();
        }
    });

    test("preserves and reuses an empty shared cart", async ({
        page,
        browser,
    }) => {
        const cart = await createCart(page);

        expect(cart.totalQuantity).toBe(0);

        await page.goto(
            `/?orderFormId=${cart.orderFormId}`,
        );

        await shareTrigger(page).click();

        await expect(
            shareDialog(page).getByText(/cualquier persona/i),
        ).toBeVisible();

        const sharedUrl =
            await shareInput(page).inputValue();

        expect(
            new URL(sharedUrl).searchParams.get("orderFormId"),
        ).toBe(cart.orderFormId);

        const { context, recipient } =
            await openRecipient(
                browser,
                page,
                sharedUrl,
            );

        try {
            await recipient.goto(sharedUrl);

            await expectCounter(recipient, 0);

            await cartTrigger(recipient).click();

            await expect(
                miniCart(recipient).getByText(
                    "Tu carrito está vacío",
                ),
            ).toBeVisible();

            await miniCart(recipient).getByRole("button", {
                name: "Cerrar carrito",
                exact: true,
            }).click();

            const addButton = recipient.getByRole("list", {
                name: "Listado de productos",
            }).getByRole("button", {
                name: "Agregar al carrito",
                exact: true,
            }).first();

            await expect(addButton).toBeEnabled();

            await addButton.click();

            await expectCounter(recipient, 1);

            expect(
                new URL(recipient.url()).searchParams.get("orderFormId"),
            ).toBe(cart.orderFormId);

            await expect.poll(async () => {
                const persisted = await getCart(
                    recipient,
                    cart.orderFormId,
                );

                return persisted.totalQuantity;
            }).toBe(1);

        } finally {
            await context.close();
        }
    });

    test("copies the complete catalog URL", async ({
        page,
    }) => {
        // Simulamos únicamente el portapapeles del sistema
        // operativo. La generación del enlace es real.

        await page.addInitScript(() => {
            Object.defineProperty(navigator, "clipboard", {
                configurable: true,

                value: {
                    writeText: async (value: string) => {
                        Reflect.set(
                            window,
                            "__copiedShareUrl",
                            value,
                        );
                    },
                },
            });
        });

        await page.goto(
            "/?page=2&sort=price-desc&view=list",
        );

        await shareTrigger(page).click();

        const expectedUrl =
            await shareInput(page).inputValue();

        await shareDialog(page).getByRole("button", {
            name: "Copiar enlace",
        }).click();

        await expect(
            shareDialog(page).getByRole("status"),
        ).toHaveText("Enlace copiado.");

        const copiedUrl = await page.evaluate(() =>
            Reflect.get(window, "__copiedShareUrl"),
        );

        expect(copiedUrl).toBe(expectedUrl);

        expect(
            new URL(copiedUrl).searchParams.get("page"),
        ).toBe("2");

        expect(
            new URL(copiedUrl).searchParams.get("sort"),
        ).toBe("price-desc");

        expect(
            new URL(copiedUrl).searchParams.get("view"),
        ).toBe("list");
    });

    test("supports manual copying, keyboard navigation and accessible responsive layouts", async ({
        page,
    }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, "clipboard", {
                configurable: true,

                value: {
                    writeText: async () => {
                        throw new Error("Clipboard denied");
                    },
                },
            });
        });

        await page.goto("/");

        const trigger = shareTrigger(page);

        await trigger.focus();
        await page.keyboard.press("Enter");

        const dialog = shareDialog(page);

        await expect(dialog).toBeVisible();

        await expect(
            shareInput(page),
        ).toBeFocused();

        await dialog.getByRole("button", {
            name: "Copiar enlace",
        }).click();

        await expect(
            dialog.getByRole("status"),
        ).toContainText("Enlace seleccionado");

        await expect(
            shareInput(page),
        ).toBeFocused();

        await expect.poll(async () => {
            return shareInput(page).evaluate((element) => {
                const input = element as HTMLInputElement;

                return (
                    input.selectionStart === 0 &&
                    input.selectionEnd === input.value.length
                );
            });
        }).toBe(true);

        // Verificamos que el modal permanece dentro
        // de los límites de la pantalla.

        const box = await dialog.boundingBox();
        const viewport = page.viewportSize();

        expect(box).not.toBeNull();
        expect(viewport).not.toBeNull();

        if (box && viewport) {
            expect(box.x).toBeGreaterThanOrEqual(-1);

            expect(box.x + box.width).toBeLessThanOrEqual(
                viewport.width + 1,
            );

            expect(box.y).toBeGreaterThanOrEqual(-1);

            expect(box.y + box.height).toBeLessThanOrEqual(
                viewport.height + 1,
            );
        }

        const accessibilityResults =
            await new AxeBuilder({ page })
                .include("dialog[open]")
                .withTags([
                    "wcag2a",
                    "wcag2aa",
                    "wcag21a",
                    "wcag21aa",
                ])
                .analyze();

        expect(
            accessibilityResults.violations,
        ).toEqual([]);

        await page.keyboard.press("Escape");

        await expect(dialog).not.toBeVisible();
        await expect(trigger).toBeFocused();

        await expect(trigger).toHaveAttribute(
            "aria-expanded",
            "false",
        );
    });
});
