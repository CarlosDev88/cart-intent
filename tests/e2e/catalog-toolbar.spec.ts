import {
    test,
    expect,
    type Page,
} from "@playwright/test";

import AxeBuilder from "@axe-core/playwright";

import {
    getCatalog,
    expectCatalog,
    getFacet,
    getOption,
    selectOption,
} from "./helpers/catalog.helper";

type Sort = "price-asc" | "price-desc" | "name-asc" | "name-desc";

interface Product {
    id: string;
    name: string;
    price: number | null;
}

function getSortSelector(page: Page) {
    return page.getByRole("combobox", {
        name: "Ordenar por",
    });
}

function getProductList(page: Page) {
    return page.getByRole("list", {
        name: "Listado de productos",
    });
}

function getGridButton(page: Page) {
    return page.getByRole("button", {
        name: "Vista cuadrícula",
    });
}

function getListButton(page: Page) {
    return page.getByRole("button", {
        name: "Vista listado",
    });
}

async function expectParam(
    page: Page,
    key: string,
    value: string | null,
) {
    await expect.poll(() =>
        new URL(page.url()).searchParams.get(key),
    ).toBe(value);
}

async function expectNoHorizontalOverflow(page: Page) {
    const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
    }));

    expect(dimensions.document)
        .toBeLessThanOrEqual(dimensions.viewport + 1);
}

const collator = new Intl.Collator("es", {
    sensitivity: "base",
    numeric: true,
});

// Verificamos el orden de los valores comerciales reales.
// No basta con comparar el frontend contra el backend,
// porque ambos podrían estar mostrando un orden incorrecto.

function expectSortedProducts(
    products: Product[],
    sort: Sort,
) {
    for (let index = 1; index < products.length; index++) {
        const previous = products[index - 1]!;
        const current = products[index]!;

        if (sort === "price-asc" || sort === "price-desc") {
            if (previous.price === null) {
                expect(current.price).toBeNull();
                continue;
            }

            if (current.price === null) {
                continue;
            }

            if (sort === "price-asc") {
                expect(previous.price)
                    .toBeLessThanOrEqual(current.price);
            } else {
                expect(previous.price)
                    .toBeGreaterThanOrEqual(current.price);
            }
        } else {
            const comparison = collator.compare(
                previous.name,
                current.name,
            );

            if (sort === "name-asc") {
                expect(comparison).toBeLessThanOrEqual(0);
            } else {
                expect(comparison).toBeGreaterThanOrEqual(0);
            }
        }
    }
}

test.describe("Catalog toolbar", () => {

    // 1-4. Ordenamiento real y continuidad entre páginas.

    for (const sort of [
        "price-asc",
        "price-desc",
        "name-asc",
        "name-desc",
    ] as const) {
        test(`sorts the complete catalog using ${sort}`, async ({ page }) => {
            await page.goto("/");

            await expect(getProductList(page)).toBeVisible();

            await getSortSelector(page).selectOption(sort);

            await expectParam(page, "sort", sort);

            await expectCatalog(page, { sort });

            const firstPage = await getCatalog(page, {
                sort,
                page: "1",
            });

            expect(firstPage.products.length)
                .toBeGreaterThan(0);

            expectSortedProducts(
                firstPage.products,
                sort,
            );

            await page.getByRole("button", {
                name: "Siguiente",
            }).click();

            await expectParam(page, "page", "2");
            await expectParam(page, "sort", sort);

            await expectCatalog(page, {
                sort,
                page: "2",
            });

            const secondPage = await getCatalog(page, {
                sort,
                page: "2",
            });

            expect(secondPage.products.length)
                .toBeGreaterThan(0);

            const combined = [
                ...firstPage.products,
                ...secondPage.products,
            ];

            expectSortedProducts(combined, sort);

            expect(
                new Set(combined.map((product) => product.id)).size,
            ).toBe(combined.length);

            expect(secondPage.total).toBe(firstPage.total);

            expect(secondPage.totalPages)
                .toBe(firstPage.totalPages);
        });
    }

    // 5. Restauración del orden predeterminado.

    test("restores the default catalog ordering", async ({ page }) => {
        await page.goto("/?sort=price-desc");

        await expectCatalog(page, {
            sort: "price-desc",
        });

        await getSortSelector(page).selectOption("default");

        await expectParam(page, "sort", null);

        await expect(getSortSelector(page))
            .toHaveValue("default");

        await expectCatalog(page);
    });

    // 6. Combinación de filtros reales y ordenamiento.

    test("combines sorting with department filters", async ({ page }) => {
        await page.goto("/?sort=price-desc");

        const catalog = await getCatalog(page, {
            sort: "price-desc",
        });

        await expectCatalog(page, {
            sort: "price-desc",
        });

        const department = getFacet(catalog, "dept");
        const option = getOption(department);

        await selectOption(page, department, option);

        await expectParam(page, "dept", option.value);
        await expectParam(page, "sort", "price-desc");

        await expectCatalog(page, {
            dept: option.value,
            sort: "price-desc",
        });

        await getSortSelector(page)
            .selectOption("name-desc");

        await expectParam(page, "dept", option.value);
        await expectParam(page, "sort", "name-desc");

        await expectCatalog(page, {
            dept: option.value,
            sort: "name-desc",
        });

        const sorted = await getCatalog(page, {
            dept: option.value,
            sort: "name-desc",
        });

        expectSortedProducts(
            sorted.products,
            "name-desc",
        );
    });

    // 7. Reinicio de paginación al cambiar el ordenamiento.

    test("resets pagination when sorting changes", async ({ page }) => {
        await page.goto("/?page=3&view=list");

        await expectCatalog(page, {
            page: "3",
        });

        await getSortSelector(page)
            .selectOption("price-asc");

        await expectParam(page, "page", null);
        await expectParam(page, "sort", "price-asc");
        await expectParam(page, "view", "list");

        await expect(
            page.getByText(/^Página 1 de /),
        ).toBeVisible();

        await expectCatalog(page, {
            sort: "price-asc",
        });
    });

    // 8. La vista no debe realizar consultas adicionales.

    test("changes presentation without requesting products again", async ({ page }) => {
        await page.goto("/?page=2&sort=price-asc");

        await expectCatalog(page, {
            page: "2",
            sort: "price-asc",
        });

        const links = getProductList(page)
            .getByRole("link");

        const initialProducts = await links.evaluateAll(
            (elements) => elements.map(
                (element) => element.getAttribute("href"),
            ),
        );

        let productRequests = 0;

        page.on("request", (request) => {
            const url = new URL(request.url());

            if (url.pathname === "/api/products") {
                productRequests++;
            }
        });

        await getListButton(page).click();

        await expectParam(page, "view", "list");
        await expectParam(page, "page", "2");
        await expectParam(page, "sort", "price-asc");

        await expect(getListButton(page))
            .toHaveAttribute("aria-pressed", "true");

        await getGridButton(page).click();

        await expectParam(page, "view", null);
        await expectParam(page, "page", "2");

        await expect(getGridButton(page))
            .toHaveAttribute("aria-pressed", "true");

        await expect.poll(() =>
            links.evaluateAll((elements) =>
                elements.map(
                    (element) => element.getAttribute("href"),
                ),
            ),
        ).toEqual(initialProducts);

        // Ventana de observación para detectar solicitudes
        // desencadenadas incorrectamente por el cambio de vista.

        await page.waitForTimeout(300);

        expect(productRequests).toBe(0);
    });

    // 9. Recarga e historial.

    test("preserves sorting and view through reload and browser history", async ({ page }) => {
        await page.goto("/");

        await expectCatalog(page);

        await getSortSelector(page)
            .selectOption("price-desc");

        await expectCatalog(page, {
            sort: "price-desc",
        });

        await getListButton(page).click();

        await expectParam(page, "view", "list");

        await page.reload();

        await expect(getSortSelector(page))
            .toHaveValue("price-desc");

        await expect(getListButton(page))
            .toHaveAttribute("aria-pressed", "true");

        await expectCatalog(page, {
            sort: "price-desc",
        });

        await page.goBack();

        await expectParam(page, "view", null);

        await expect(getGridButton(page))
            .toHaveAttribute("aria-pressed", "true");

        await expect(getSortSelector(page))
            .toHaveValue("price-desc");

        await page.goBack();

        await expect(getSortSelector(page))
            .toHaveValue("default");

        await expectCatalog(page);

        await page.goForward();

        await expect(getSortSelector(page))
            .toHaveValue("price-desc");

        await expectCatalog(page, {
            sort: "price-desc",
        });
    });

    // 10. Respuestas fuera de orden.

    test("discards obsolete sorting responses", async ({ page }) => {
        await page.goto("/");

        await expectCatalog(page);

        const oldResponse = await getCatalog(page, {
            sort: "price-asc",
        });

        let releaseOld!: () => void;
        let notifyStarted!: () => void;
        let notifyFinished!: () => void;

        const holdOld = new Promise<void>((resolve) => {
            releaseOld = resolve;
        });

        const oldStarted = new Promise<void>((resolve) => {
            notifyStarted = resolve;
        });

        const oldFinished = new Promise<void>((resolve) => {
            notifyFinished = resolve;
        });

        await page.route("**/api/products?*", async (route) => {
            const url = new URL(route.request().url());

            if (url.searchParams.get("sort") !== "price-asc") {
                await route.continue();
                return;
            }

            notifyStarted();

            await holdOld;

            try {
                await route.fulfill({
                    status: 200,
                    json: oldResponse,
                });
            } catch {
                // React Query puede cancelar una solicitud
                // que ya no corresponde al estado actual.
            } finally {
                notifyFinished();
            }
        });

        try {
            await getSortSelector(page)
                .selectOption("price-asc");

            await oldStarted;

            await expect(
                page.getByText("Cargando productos"),
            ).toBeVisible();

            await getSortSelector(page)
                .selectOption("price-desc");

            await expectCatalog(page, {
                sort: "price-desc",
            });
        } finally {
            releaseOld();
        }

        await oldFinished;

        await expect(getSortSelector(page))
            .toHaveValue("price-desc");

        await expectCatalog(page, {
            sort: "price-desc",
        });

        await expectParam(page, "sort", "price-desc");
    });

    // 11. Distribución responsive y desbordamiento.

    test("renders responsive grid and list presentations without overflow", async ({ page }) => {
        await page.goto("/");

        await expectCatalog(page);

        const viewport = page.viewportSize()?.width ?? 1440;
        const productList = getProductList(page);

        const expectedColumns =
            viewport >= 1240 ? 4 :
            viewport >= 768 ? 3 :
            viewport >= 600 ? 2 : 1;

        const getColumns = () =>
            productList.evaluate((element) =>
                getComputedStyle(element)
                    .gridTemplateColumns
                    .trim()
                    .split(/\s+/)
                    .length,
            );

        await expect.poll(getColumns)
            .toBe(expectedColumns);

        await expectNoHorizontalOverflow(page);

        if (viewport < 600) {
            await expect(
                page.getByText("⇵", { exact: true }),
            ).toBeVisible();

            await expect(
                page.getByText("Ordenar por:", { exact: true }),
            ).not.toBeVisible();

            const toolbar = page.getByRole("group", {
                name: "Controles del catálogo",
            });

            const toolbarBox = await toolbar.boundingBox();
            const listButtonBox =
                await getListButton(page).boundingBox();

            expect(toolbarBox).not.toBeNull();
            expect(listButtonBox).not.toBeNull();

            expect(
                Math.abs(
                    toolbarBox!.x + toolbarBox!.width -
                    listButtonBox!.x - listButtonBox!.width,
                ),
            ).toBeLessThanOrEqual(3);
        } else {
            await expect(
                page.getByText("Ordenar por:", { exact: true }),
            ).toBeVisible();

            await expect(
                page.getByText("⇵", { exact: true }),
            ).not.toBeVisible();
        }

        await getListButton(page).click();

        await expect.poll(getColumns).toBe(1);

        const firstLink = productList
            .getByRole("link").first();

        await expect.poll(() =>
            firstLink.evaluate(
                (element) => getComputedStyle(element).flexDirection,
            ),
        ).toBe("row");

        if (viewport >= 768) {
            const card = productList
                .getByRole("article").first();

            const button = card.getByRole("button");

            await expect(button).toHaveCSS(
                "white-space",
                "nowrap",
            );

            const fits = await button.evaluate(
                (element) =>
                    element.scrollWidth <= element.clientWidth + 1,
            );

            expect(fits).toBe(true);
        }

        await expectNoHorizontalOverflow(page);

        await getGridButton(page).click();

        await expect.poll(getColumns)
            .toBe(expectedColumns);

        await expectNoHorizontalOverflow(page);
    });

    // 12. Accesibilidad en ambas vistas.

    test("has no WCAG A or AA violations in either presentation", async ({ page }) => {
        await page.goto("/?sort=price-asc");

        await expectCatalog(page, {
            sort: "price-asc",
        });

        const gridResults = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
            .analyze();

        expect(gridResults.violations).toEqual([]);

        await getListButton(page).click();

        await expectParam(page, "view", "list");

        const listResults = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
            .analyze();

        expect(listResults.violations).toEqual([]);
    });

    // 13-14. Navegación a PDP desde ambas presentaciones.

    for (const view of ["grid", "list"] as const) {
        test(`navigates to product detail from ${view} view`, async ({ page }) => {
            await page.goto(
                `/?sort=price-asc&view=${view}`,
            );

            await expectCatalog(page, {
                sort: "price-asc",
            });

            const link = getProductList(page)
                .getByRole("link").first();

            const href = await link.getAttribute("href");

            expect(href).toBeTruthy();

            const productName = await link.getByRole("heading").innerText();
            await link.click();

            await expect.poll(() =>
                new URL(page.url()).pathname,
            ).toBe(href);

            await expect(
                page.getByRole("heading", {
                    name: productName, level: 1,
                }),
            ).toBeVisible();

            await page.goBack();

            await expect(getSortSelector(page))
                .toHaveValue("price-asc");

            await expect(
                view === "grid"
                    ? getGridButton(page)
                    : getListButton(page),
            ).toHaveAttribute("aria-pressed", "true");

            await expectCatalog(page, {
                sort: "price-asc",
            });
        });
    }
});

