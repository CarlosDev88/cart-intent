import {
    test,
    expect,
    type Page,
} from "@playwright/test";

import {
    getCatalog,
    getFacet,
    getOption,
    selectOption,
} from "./helpers/catalog.helper";

type CatalogResponse =
    Awaited<ReturnType<typeof getCatalog>>;

function searchInput(page: Page) {
    return page.getByRole("searchbox", {
        name: "Buscar productos",
    });
}

function autocomplete(page: Page) {
    return page.getByRole("region", {
        name: "Resultados rápidos de búsqueda",
    });
}

function productList(page: Page) {
    return page.getByRole("list", {
        name: "Listado de productos",
    });
}

function miniCart(page: Page) {
    return page.getByRole("dialog", {
        name: "Tu carrito",
    });
}

async function submitSearch(
    page: Page,
    query: string,
) {
    await searchInput(page).fill(query);
    await searchInput(page).press("Enter");

    await expect.poll(() =>
        new URL(page.url()).searchParams.get("q"),
    ).toBe(query);
}

async function getSearch(
    page: Page,
    params: Record<string, string>,
): Promise<CatalogResponse> {
    const query = new URLSearchParams(params);

    const response = await page.request.get(
        `/api/search?${query.toString()}`,
    );

    expect(response.ok()).toBeTruthy();

    return await response.json() as CatalogResponse;
}

async function expectSearchResults(
    page: Page,
    params: Record<string, string>,
) {
    const expected = await getSearch(page, params);

    await expect(
        page.getByText(
            `${expected.total} resultados`,
            { exact: true },
        ),
    ).toBeVisible();

    const links = productList(page).getByRole("link");

    await expect(links).toHaveCount(
        expected.products.length,
    );

    await expect.poll(async () =>
        links.evaluateAll((elements) =>
            elements.map((element) =>
                new URL(
                    element.getAttribute("href") ?? "",
                    window.location.origin,
                ).pathname,
            ),
        ),
    ).toEqual(
        expected.products.map(
            (product) => `/producto/${product.id}`,
        ),
    );

    return expected;
}

test.describe("Catalog search", () => {
    test("searches real products and preserves the query when paginating, filtering and sorting", async ({
        page,
    }) => {
        await page.goto("/");

        await submitSearch(page, "leche");

        await expect(
            autocomplete(page),
        ).not.toBeVisible();

        const initial = await expectSearchResults(
            page,
            { q: "leche" },
        );

        expect(initial.totalPages).toBeGreaterThan(1);

        await page.getByRole("button", {
            name: "Siguiente",
            exact: true,
        }).click();

        await expect.poll(() =>
            new URL(page.url()).searchParams.get("page"),
        ).toBe("2");

        const secondPage = await expectSearchResults(
            page,
            {
                q: "leche",
                page: "2",
            },
        );

        const brandFacet = getFacet(
            secondPage,
            "brand",
        );

        const brand = getOption(brandFacet);

        await selectOption(
            page,
            brandFacet,
            brand,
        );

        await expect.poll(() =>
            new URL(page.url()).searchParams.get("brand"),
        ).toBe(brand.value);

        const filteredUrl = new URL(page.url());

        expect(filteredUrl.searchParams.get("q")).toBe("leche");
        expect(filteredUrl.searchParams.has("page")).toBe(false);

        await page.getByRole("combobox", {
            name: "Ordenar por",
        }).selectOption("price-desc");

        await expectSearchResults(page, {
            q: "leche",
            brand: brand.value,
            sort: "price-desc",
        });
    });

    test("supports horizontal autocomplete, adding products and navigation to the PDP", async ({
        page,
    }) => {
        await page.goto("/");

        await searchInput(page).fill("le");

        await expect(
            autocomplete(page),
        ).not.toBeVisible();

        await searchInput(page).fill("leche");

        const panel = autocomplete(page);

        await expect(panel).toBeVisible();

        const products = panel.getByRole("list", {
            name: "Productos encontrados",
        });

        await expect(
            products.getByRole("listitem"),
        ).toHaveCount(4);

        expect(
            new URL(page.url()).searchParams.has("q"),
        ).toBe(false);

        // Verificamos que exista desplazamiento horizontal
        // y que el panel no desborde la página.

        expect(
            await products.evaluate((element) =>
                element.scrollWidth > element.clientWidth,
            ),
        ).toBe(true);

        await page.keyboard.press("Escape");

        await expect(panel).not.toBeVisible();
        await expect(searchInput(page)).toBeFocused();

        await searchInput(page).click();

        await expect(
            products.getByRole("listitem"),
        ).toHaveCount(4);

        const addButton = products.getByRole("button", {
            name: "Agregar al carrito",
            exact: true,
        }).first();

        await expect(addButton).toBeEnabled();

        await addButton.click();

        await expect(
            miniCart(page),
        ).toBeVisible();

        await expect(
            page.locator("#cart-trigger"),
        ).toHaveAttribute(
            "aria-label",
            "Carrito, 1 unidades",
        );

        await expect(panel).not.toBeVisible();

        await expect.poll(() =>
            new URL(page.url()).searchParams.get("orderFormId"),
        ).not.toBeNull();

        const orderFormId =
            new URL(page.url()).searchParams.get("orderFormId");

        await miniCart(page).getByRole("button", {
            name: "Cerrar carrito",
            exact: true,
        }).click();

        await searchInput(page).click();

        await expect(panel).toBeVisible();

        const link = products.getByRole("link").first();

        const href =
            await link.getAttribute("href");

        expect(href).not.toBeNull();

        await link.click();

        await expect.poll(() =>
            new URL(page.url()).pathname,
        ).toBe(
            new URL(href ?? "", page.url()).pathname,
        );

        expect(
            new URL(page.url()).searchParams.get("orderFormId"),
        ).toBe(orderFormId);

        await expect(panel).not.toBeVisible();

        await page.getByRole("link", {
            name: /Volver a resultados/,
        }).click();

        await expect.poll(() =>
            new URL(page.url()).searchParams.get("q"),
        ).toBe("leche");
    });

    test("restores a shared search and cart in another browser context", async ({
        page,
        browser,
    }) => {
        await page.goto("/");

        await submitSearch(page, "leche");

        await productList(page).getByRole("button", {
            name: "Agregar al carrito",
            exact: true,
        }).first().click();

        await expect(
            miniCart(page),
        ).toBeVisible();

        await miniCart(page).getByRole("button", {
            name: "Cerrar carrito",
            exact: true,
        }).click();

        await expect.poll(() =>
            new URL(page.url()).searchParams.get("orderFormId"),
        ).not.toBeNull();

        const orderFormId =
            new URL(page.url()).searchParams.get("orderFormId");

        await expect.poll(async () => {
            const response = await page.request.get(
                `/api/cart/${orderFormId}`,
            );

            if (!response.ok()) return 0;

            const orderForm = await response.json();

            return orderForm.totalQuantity;
        }).toBe(1);

        expect(
            new URL(page.url()).pathname,
        ).toBe("/s");

        expect(
            new URL(page.url()).searchParams.get("q"),
        ).toBe("leche");

        await page.getByRole("button", {
            name: "Compartir",
            exact: true,
        }).click();

        const sharedUrl = await page.getByRole("textbox", {
            name: "Enlace de la búsqueda",
        }).inputValue();

        const url = new URL(sharedUrl);

        expect(url.pathname).toBe("/s");
        expect(url.searchParams.get("q")).toBe("leche");
        expect(url.searchParams.get("orderFormId")).toBe(orderFormId);

        const context = await browser.newContext({
            baseURL: url.origin,
            viewport: page.viewportSize() ?? undefined,
        });

        try {
            const recipient = await context.newPage();

            await recipient.goto(sharedUrl);

            await expect(
                searchInput(recipient),
            ).toHaveValue("leche");

            await expectSearchResults(recipient, {
                q: "leche",
            });

            await expect(
                recipient.locator("#cart-trigger"),
            ).toHaveAttribute(
                "aria-label",
                "Carrito, 1 unidades",
            );
        } finally {
            await context.close();
        }
    });

    test("recovers from search errors and handles empty results", async ({
        page,
    }) => {
        let shouldFail = true;
        let failedRequests = 0;

        await page.route(
            (url) =>
                url.pathname === "/api/search" &&
                url.searchParams.get("q") === "leche",

            async (route) => {
                if (shouldFail) {
                    failedRequests++;

                    await route.fulfill({
                        status: 500,

                        json: {
                            message: "Search unavailable",
                        },
                    });

                    return;
                }

                await route.continue();
            },
        );

        await page.goto("/s?q=leche");

        await expect(
            page.getByText(
                "No pudimos completar la búsqueda",
            ),
        ).toBeVisible({
            timeout: 15000,
        });

        expect(failedRequests).toBeGreaterThan(0);

        shouldFail = false;

        await page.getByRole("button", {
            name: "Reintentar",
        }).click();

        await expectSearchResults(page, {
            q: "leche",
        });

        await submitSearch(page, "qzxw987");

        await expect(
            page.getByText(
                "No se encontraron productos",
            ),
        ).toBeVisible();

        await page.getByRole("button", {
            name: "Limpiar búsqueda",
        }).click();

        await expect(
            page.getByRole("heading", {
                name: "Todos los productos",
            }),
        ).toBeVisible();

        expect(
            new URL(page.url()).searchParams.has("q"),
        ).toBe(false);
    });
});
