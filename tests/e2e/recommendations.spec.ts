import {
    test,
    expect,
    type Page,
    type APIRequestContext,
} from "@playwright/test";

import AxeBuilder from "@axe-core/playwright";

interface Product {
    id: string;
    name: string;
    price: number | null;
    available: boolean;
    skuCount: number;
    defaultSkuId: string | null;
}

interface Recommendation {
    product: Product;
    reasonLabel: string;
}

interface RecommendationResponse {
    recommendations: Recommendation[];
    recommendationMode: "hybrid" | "rules" | "none";
}

interface OrderForm {
    orderFormId: string;

    items: Array<{
        skuId: string;
        productId: string;
        quantity: number;
        lineTotal: number;
    }>;

    totalQuantity: number;
    value: number;
}

// Encontramos el producto dentro del catálogo sembrado.
// No dependemos de UUID generados en una máquina específica.

async function findSourceProduct(
    request: APIRequestContext,
): Promise<Product & { defaultSkuId: string }> {
    for (let page = 1; page <= 25; page++) {
        const response = await request.get(
            `/api/products?page=${page}`,
        );

        expect(response.ok()).toBe(true);

        const catalog = await response.json() as {
            products: Product[];
        };

        const product = catalog.products.find(
            (item) =>
                /avena en hojuelas fit graan 400 g/i.test(item.name)
                && item.available
                && item.skuCount === 1,
        );

        if (product && product.defaultSkuId) {
            return {
                ...product,
                defaultSkuId: product.defaultSkuId,
            };
        }

        if (catalog.products.length === 0) {
            break;
        }
    }

    throw new Error(
        "The seeded complementary-product scenario was not found.",
    );
}

async function getRecommendations(
    request: APIRequestContext,
    context: {
        productId?: string;
        orderFormId?: string;
    },
): Promise<RecommendationResponse> {
    const params = new URLSearchParams();

    if (context.productId) {
        params.set("productId", context.productId);
    }

    if (context.orderFormId) {
        params.set("orderFormId", context.orderFormId);
    }

    const response = await request.get(
        `/api/recommendations?${params.toString()}`,
    );

    expect(response.ok()).toBe(true);

    return await response.json() as RecommendationResponse;
}

function getPurchasableRecommendation(
    response: RecommendationResponse,
): Recommendation {
    const recommendation = response.recommendations.find(
        ({ product }) =>
            product.available
            && product.skuCount === 1
            && product.defaultSkuId !== null,
    );

    expect(
        recommendation,
        "Expected an available single-SKU recommendation",
    ).toBeDefined();

    if (!recommendation) {
        throw new Error("No purchasable recommendation found.");
    }

    return recommendation;
}

// Cada escenario crea su propio carrito persistente.
// Así evitamos interferencias entre navegadores y workers.

async function createCart(
    request: APIRequestContext,
    skuId: string,
): Promise<OrderForm> {
    const created = await request.post("/api/cart");

    expect(created.ok()).toBe(true);

    const empty = await created.json() as OrderForm;

    const updated = await request.patch(
        `/api/cart/${empty.orderFormId}/items/${skuId}`,
        {
            data: {
                quantity: 1,
            },
        },
    );

    expect(updated.ok()).toBe(true);

    return await updated.json() as OrderForm;
}

async function getCart(
    request: APIRequestContext,
    orderFormId: string,
): Promise<OrderForm> {
    const response = await request.get(
        `/api/cart/${orderFormId}`,
    );

    expect(response.ok()).toBe(true);

    return await response.json() as OrderForm;
}

function detailShelf(page: Page) {
    return page.getByRole("main").getByRole("region", {
        name: "Recomendaciones",
    });
}

function miniCart(page: Page) {
    return page.getByRole("dialog", {
        name: "Tu carrito",
    });
}

function miniShelf(page: Page) {
    return miniCart(page).getByRole("region", {
        name: "Recomendaciones",
    });
}

function cartItems(page: Page) {
    return miniCart(page).getByRole("list", {
        name: "Productos del carrito",
    });
}

async function openCart(page: Page) {
    await page.locator("#cart-trigger").click();

    await expect(
        miniCart(page),
    ).toBeVisible();
}

async function closeCart(page: Page) {
    await miniCart(page).getByRole("button", {
        name: "Cerrar carrito",
    }).click();

    await expect(
        miniCart(page),
    ).not.toBeVisible();
}

function productUrl(
    productId: string,
    orderFormId?: string,
) {
    return orderFormId
        ? `/producto/${productId}?orderFormId=${orderFormId}`
        : `/producto/${productId}`;
}

test.describe("Contextual recommendations", () => {
    let source: Product & { defaultSkuId: string };

    test.beforeAll(async ({ request }) => {
        source = await findSourceProduct(request);
    });

    test("adds a real complementary product from the PDP", async ({
        page,
        request,
    }) => {
        const response = await getRecommendations(
            request,
            { productId: source.id },
        );

        const candidate = getPurchasableRecommendation(
            response,
        );

        const product = candidate.product;

        await page.goto(productUrl(source.id));

        const shelf = detailShelf(page);

        await expect(shelf).toBeVisible();

        const card = shelf.getByRole("article").filter({
            has: page.getByRole("heading", {
                name: product.name,
                exact: true,
            }),
        });

        await expect(card).toBeVisible();

        await expect(
            card.getByText(candidate.reasonLabel, {
                exact: true,
            }),
        ).toBeVisible();

        await card.getByRole("button", {
            name: `Agregar ${product.name} al carrito`,
            exact: true,
        }).click();

        await expect(miniCart(page)).toBeVisible();

        await expect(
            cartItems(page).getByText(product.name, {
                exact: true,
            }),
        ).toBeVisible();

        const orderFormId = new URL(
            page.url(),
        ).searchParams.get("orderFormId");

        expect(orderFormId).not.toBeNull();

        if (!orderFormId) {
            throw new Error("Cart identifier was not persisted.");
        }

        const persisted = await getCart(
            request,
            orderFormId,
        );

        expect(persisted.totalQuantity).toBe(1);

        expect(persisted.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    productId: product.id,
                    skuId: product.defaultSkuId,
                    quantity: 1,
                }),
            ]),
        );

        expect(persisted.value).toBe(product.price);

        await closeCart(page);

        await expect(
            detailShelf(page).getByRole("heading", {
                name: product.name,
                exact: true,
            }),
        ).toHaveCount(0);
    });

    test("synchronizes minicart and PDP after adding a recommendation", async ({
        page,
        request,
    }) => {
        const initial = await createCart(
            request,
            source.defaultSkuId,
        );

        const response = await getRecommendations(
            request,
            {
                orderFormId: initial.orderFormId,
            },
        );

        const product = getPurchasableRecommendation(
            response,
        ).product;

        await page.goto(
            productUrl(source.id, initial.orderFormId),
        );

        await expect(
            page.locator("#cart-trigger"),
        ).toHaveAttribute(
            "aria-label",
            "Carrito, 1 unidades",
        );

        await openCart(page);

        const shelf = miniShelf(page);

        await expect(shelf).toBeVisible();

        const addButton = shelf.getByRole("button", {
            name: `Agregar ${product.name} al carrito`,
            exact: true,
        });

        await expect(addButton).toBeEnabled();

        const confirmedMutation = page.waitForResponse(
            (response) =>
                response.request().method() === "PATCH"
                && new URL(response.url()).pathname ===
                    `/api/cart/${initial.orderFormId}/items/${product.defaultSkuId}`,
        );

        await addButton.click();

        expect(
            (await confirmedMutation).ok(),
        ).toBe(true);

        await expect(
            cartItems(page).getByText(product.name, {
                exact: true,
            }),
        ).toBeVisible();

        await expect(addButton).toHaveCount(0);

        await expect(
            page.locator("#cart-trigger"),
        ).toHaveAttribute(
            "aria-label",
            "Carrito, 2 unidades",
        );

        const persisted = await getCart(
            request,
            initial.orderFormId,
        );

        expect(persisted.totalQuantity).toBe(2);

        expect(persisted.value).toBe(
            persisted.items.reduce(
                (total, item) => total + item.lineTotal,
                0,
            ),
        );

        expect(persisted.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    productId: product.id,
                    quantity: 1,
                }),
            ]),
        );

        await closeCart(page);

        await expect(
            detailShelf(page).getByRole("heading", {
                name: product.name,
                exact: true,
            }),
        ).toHaveCount(0);

        expect(
            new URL(page.url()).searchParams.get("orderFormId"),
        ).toBe(initial.orderFormId);

        // Verificamos que la adición también sobrevive
        // a una recarga completa del navegador.

        await page.reload();

        await expect(
            page.locator("#cart-trigger"),
        ).toHaveAttribute(
            "aria-label",
            "Carrito, 2 unidades",
        );
    });

    test("uses a responsive carousel without page overflow", async ({
        page,
        request,
    }) => {
        const initial = await createCart(
            request,
            source.defaultSkuId,
        );

        await page.goto(
            productUrl(source.id, initial.orderFormId),
        );

        const detailList = detailShelf(page).getByRole("list", {
            name: "Productos complementarios",
        });

        await expect(detailList).toBeVisible();

        const viewport = page.viewportSize();

        // En celular mostramos exactamente una tarjeta
        // por área visible en la PDP.

        if (viewport && viewport.width < 768) {
            const ratio = await detailList.evaluate((list) => {
                const card = list.querySelector("li");

                return card
                    ? card.getBoundingClientRect().width / list.clientWidth
                    : 0;
            });

            expect(ratio).toBeGreaterThan(0.90);
            expect(ratio).toBeLessThanOrEqual(1.01);
        }

        expect(
            await page.evaluate(
                () =>
                    document.documentElement.scrollWidth
                    <= document.documentElement.clientWidth + 1,
            ),
        ).toBe(true);

        await openCart(page);

        const shelf = miniShelf(page);

        const list = shelf.getByRole("list", {
            name: "Productos complementarios",
        });

        await expect(list).toBeVisible();

        const dimensions = await list.evaluate((element) => {
            const card = element.querySelector("li");

            return {
                width: element.clientWidth,
                scrollWidth: element.scrollWidth,
                cardWidth: card?.getBoundingClientRect().width ?? 0,
                scrollbarWidth: getComputedStyle(element).scrollbarWidth,
            };
        });

        // El minicart conserva una tarjeta por vista
        // independientemente del dispositivo.

        expect(
            dimensions.cardWidth / dimensions.width,
        ).toBeGreaterThan(0.90);

        expect(
            dimensions.cardWidth / dimensions.width,
        ).toBeLessThanOrEqual(1.01);

        expect(dimensions.scrollWidth)
            .toBeGreaterThan(dimensions.width);

        expect(dimensions.scrollbarWidth).toBe("none");

        const next = shelf.getByRole("button", {
            name: "Más recomendaciones",
        });

        const previous = shelf.getByRole("button", {
            name: "Recomendaciones anteriores",
        });

        await expect(next).toBeEnabled();

        await next.click();

        await expect.poll(
            () => list.evaluate((element) => element.scrollLeft),
        ).toBeGreaterThan(0);

        await expect(previous).toBeEnabled();

        await previous.click();

        await expect.poll(
            () => list.evaluate((element) => element.scrollLeft),
        ).toBeLessThanOrEqual(2);
    });

    test("recovers from a recommendations service error", async ({
        page,
    }) => {
        let blocked = true;

        // Simulamos exclusivamente el fallo del servicio
        // de recomendaciones, no del catálogo o carrito.

        await page.route(
            "**/api/recommendations**",
            async (route) => {
                if (blocked) {
                    await route.fulfill({
                        status: 404,

                        json: {
                            error: {
                                code: "RECOMMENDATION_ERROR",
                                message: "Recommendations unavailable",
                            },
                        },
                    });

                    return;
                }

                await route.continue();
            },
        );

        await page.goto(productUrl(source.id));

        await expect(
            page.getByRole("heading", {
                name: source.name,
                exact: true,
            }),
        ).toBeVisible();

        await expect(
            detailShelf(page).getByText(
                "No pudimos cargar las recomendaciones",
            ),
        ).toBeVisible();

        await expect(
            page.getByRole("main").getByRole("button", {
                name: "Agregar al carrito",
                exact: true,
            }),
        ).toBeEnabled();

        blocked = false;

        await detailShelf(page).getByRole("button", {
            name: "Reintentar",
        }).click();

        await expect(
            detailShelf(page).getByRole("list", {
                name: "Productos complementarios",
            }),
        ).toBeVisible();
    });

    test("handles a context without complementary products", async ({
        page,
    }) => {
        const response = page.waitForResponse(
            (response) =>
                new URL(response.url()).pathname
                    === "/api/recommendations"
                && response.status() === 200,
        );

        await page.route(
            "**/api/recommendations**",
            async (route) => {
                await route.fulfill({
                    status: 200,

                    json: {
                        recommendations: [],
                        recommendationMode: "none",
                    },
                });
            },
        );

        await page.goto(productUrl(source.id));

        await response;

        await expect(
            page.getByRole("main").getByText(
                "Cargando recomendaciones",
            ),
        ).toHaveCount(0);

        await expect(
            page.getByRole("main").getByRole("list", {
                name: "Productos complementarios",
            }),
        ).toHaveCount(0);

        await expect(
            page.getByRole("heading", {
                name: source.name,
                exact: true,
            }),
        ).toBeVisible();

        await expect(
            page.getByRole("main").getByRole("button", {
                name: "Agregar al carrito",
                exact: true,
            }),
        ).toBeEnabled();
    });

    test("has no WCAG A or AA violations in recommendation shelves", async ({
        page,
        request,
    }) => {
        const initial = await createCart(
            request,
            source.defaultSkuId,
        );

        await page.goto(
            productUrl(source.id, initial.orderFormId),
        );

        await expect(
            detailShelf(page).getByRole("list", {
                name: "Productos complementarios",
            }),
        ).toBeVisible();

        const detailResults = await new AxeBuilder({ page })
            .include('main section[aria-label="Recomendaciones"]')
            .withTags([
                "wcag2a",
                "wcag2aa",
                "wcag21a",
                "wcag21aa",
            ])
            .analyze();

        expect(detailResults.violations).toEqual([]);

        await openCart(page);

        await expect(
            miniShelf(page).getByRole("list", {
                name: "Productos complementarios",
            }),
        ).toBeVisible();

        const cartResults = await new AxeBuilder({ page })
            .include("dialog[open]")
            .withTags([
                "wcag2a",
                "wcag2aa",
                "wcag21a",
                "wcag21aa",
            ])
            .analyze();

        expect(cartResults.violations).toEqual([]);
    });
});
