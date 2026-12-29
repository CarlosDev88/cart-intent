import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

import {
    getCatalog,
    getFacet,
    getOption,
    getSection,
    getCheckbox,
    openFilters,
    confirmFilters,
    selectOption,
    expectCatalog,
    usesDrawer,
} from "./helpers/catalog.helper";

test.describe("Catalog filters", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/");
        await expectCatalog(page);
    });

    // =====================================================
    // PRUEBAS COMUNES
    // =====================================================

    test("renders dynamic filter sections", async ({ page }) => {
        const catalog = await getCatalog(page);
        const panel = await openFilters(page);

        for (const filter of catalog.filters) {
            if (
                filter.type !== "range" &&
                !filter.values?.length
            ) {
                continue;
            }

            if (
                filter.type === "range" &&
                !filter.range
            ) {
                continue;
            }

            await expect(
                getSection(panel, filter.label),
            ).toBeVisible();
        }
    });

    test("filters products by department", async ({ page }) => {
        const catalog = await getCatalog(page);
        const facet = getFacet(catalog, "dept");
        const option = getOption(facet);

        await selectOption(page, facet, option);

        await expect.poll(() =>
            new URL(page.url()).searchParams.get("dept"),
        ).toBe(option.value);

        await expectCatalog(page, {
            dept: option.value,
        });
    });

    test("clears categories when leaving a department and allows switching", async ({ page }) => {
        const catalog = await getCatalog(page);

        const department = getFacet(catalog, "dept");

        const first = getOption(
            department,
            "ropa-y-accesorios",
        );

        const second = department.values?.find(
            (option) =>
                option.value !== first.value &&
                option.quantity > 0,
        );

        if (!second) {
            throw new Error("Second department unavailable");
        }

        await selectOption(page, department, first);

        const filtered = await getCatalog(page, {
            dept: first.value,
        });

        await expectCatalog(page, {
            dept: first.value,
        });

        const category = getFacet(filtered, "category");
        const categoryOption = getOption(category);

        await selectOption(
            page,
            category,
            categoryOption,
        );

        await expectCatalog(page, {
            dept: first.value,
            category: categoryOption.value,
        });

        // Desmarcamos el departamento actual antes de cambiar.
        // El backend limita los departamentos según la categoría.

        await selectOption(page, department, first);

        await expect.poll(() =>
            new URL(page.url()).searchParams.has("dept"),
        ).toBe(false);

        await expect.poll(() =>
            new URL(page.url()).searchParams.has("category"),
        ).toBe(false);

        await expectCatalog(page);

        await selectOption(page, department, second);

        await expect.poll(() =>
            new URL(page.url()).searchParams.has("category"),
        ).toBe(false);

        await expectCatalog(page, {
            dept: second.value,
        });
    });

    test("filters through the category hierarchy", async ({ page }) => {
        const catalog = await getCatalog(page);
        const category = getFacet(catalog, "category");

        const option = category.values?.find(
            (item) =>
                item.quantity > 0 &&
                item.parentValue !== null &&
                item.parentValue !== undefined,
        );

        if (!option) {
            throw new Error("Hierarchical category unavailable");
        }

        await selectOption(page, category, option);

        await expectCatalog(page, {
            category: option.value,
        });
    });

    test("supports multiple brands", async ({ page }) => {
        const catalog = await getCatalog(page);
        const brand = getFacet(catalog, "brand");

        const options = brand.values?.filter(
            (option) => option.quantity > 0,
        ).slice(0, 2) ?? [];

        expect(options).toHaveLength(2);

        const first = options[0]!;
        const second = options[1]!;

        await selectOption(page, brand, first);

        await expectCatalog(page, {
            brand: first.value,
        });

        await selectOption(page, brand, second);

        await expect.poll(() =>
            new URL(page.url())
                .searchParams
                .getAll("brand")
                .sort(),
        ).toEqual(
            [first.value, second.value].sort(),
        );

        const expectedResponse = await getCatalog(page, {
            brand: first.value,
        });

        expect(expectedResponse.total).toBeGreaterThan(0);

        // Comparamos la selección múltiple con la API real.
        const response = await page.request.get(
            "/api/products?" +
            new URLSearchParams([
                ["brand", first.value],
                ["brand", second.value],
            ]).toString(),
        );

        expect(response.ok()).toBeTruthy();

        const expected: {
            total: number;
            products: { id: string }[];
        } = await response.json();

        expect(expected.total).toBeGreaterThan(
            expectedResponse.total,
        );

        await expect(
            page.getByText(
                `${expected.total} resultados`,
                { exact: true },
            ),
        ).toBeVisible();

        const links = page.getByRole("list", {
            name: "Listado de productos",
        }).getByRole("link");

        await expect.poll(async () =>
            links.evaluateAll((items) =>
                items.map((item) =>
                    item.getAttribute("href"),
                ),
            ),
        ).toEqual(
            expected.products.map(
                (product) => `/producto/${product.id}`,
            ),
        );
    });

    test("combines color and size filters", async ({ page }) => {
        const catalog = await getCatalog(page);

        const department = getFacet(catalog, "dept");

        await selectOption(
            page,
            department,
            getOption(department, "ropa-y-accesorios"),
        );

        await expectCatalog(page, {
            dept: "ropa-y-accesorios",
        });

        const clothing = await getCatalog(page, {
            dept: "ropa-y-accesorios",
        });

        const color = getFacet(clothing, "color");

        await selectOption(
            page,
            color,
            getOption(color, "#000000"),
        );

        await expectCatalog(page, {
            dept: "ropa-y-accesorios",
            color: "#000000",
        });

        const blackClothing = await getCatalog(page, {
            dept: "ropa-y-accesorios",
            color: "#000000",
        });

        const size = getFacet(blackClothing, "sizeAttr");

        await selectOption(
            page,
            size,
            getOption(size, "M"),
        );

        await expectCatalog(page, {
            dept: "ropa-y-accesorios",
            color: "#000000",
            sizeAttr: "M",
        });
    });

    test("filters by price range", async ({ page }) => {
        const panel = await openFilters(page);

        await panel.getByLabel("Desde ($)", {
            exact: true,
        }).fill("10000");

        await panel.getByLabel("Hasta ($)", {
            exact: true,
        }).fill("50000");

        await panel.getByRole("button", {
            name: "Aplicar precio",
        }).click();

        await confirmFilters(page, panel);

        await expectCatalog(page, {
            min: "10000",
            max: "50000",
        });
    });

    test("synchronizes price sliders and numeric inputs", async ({ page }) => {
        const panel = await openFilters(page);

        const minimum = panel.getByRole("slider", {
            name: "Precio mínimo",
        });

        const maximum = panel.getByRole("slider", {
            name: "Precio máximo",
        });

        const initialMin = Number(
            await minimum.inputValue(),
        );

        const initialMax = Number(
            await maximum.inputValue(),
        );

        await minimum.focus();
        await minimum.press("ArrowRight");

        await expect(
            panel.getByLabel("Desde ($)", {
                exact: true,
            }),
        ).toHaveValue(String(initialMin + 1));

        await maximum.focus();
        await maximum.press("ArrowLeft");

        await expect(
            panel.getByLabel("Hasta ($)", {
                exact: true,
            }),
        ).toHaveValue(String(initialMax - 1));
    });

    test("rejects invalid price ranges", async ({ page }) => {
        const panel = await openFilters(page);

        await panel.getByLabel("Desde ($)", {
            exact: true,
        }).fill("50000");

        await panel.getByLabel("Hasta ($)", {
            exact: true,
        }).fill("10000");

        await expect(
            panel.getByRole("button", {
                name: "Aplicar precio",
            }),
        ).toBeDisabled();

        await expect(
            panel.getByRole("alert"),
        ).toContainText(
            "Ingresa un rango de precios válido.",
        );

        expect(
            new URL(page.url()).searchParams.has("min"),
        ).toBe(false);
    });

    test("returns to the first page when applying filters", async ({ page }) => {
        await page.goto("/?page=2");

        await expectCatalog(page, {
            page: "2",
        });

        const catalog = await getCatalog(page);
        const department = getFacet(catalog, "dept");
        const option = getOption(department);

        await selectOption(
            page,
            department,
            option,
        );

        await expect.poll(() =>
            new URL(page.url()).searchParams.has("page"),
        ).toBe(false);

        await expectCatalog(page, {
            dept: option.value,
        });
    });

    test("preserves filters across reload and browser history", async ({ page }) => {
        const catalog = await getCatalog(page);
        const department = getFacet(catalog, "dept");
        const option = getOption(department);

        await selectOption(
            page,
            department,
            option,
        );

        await expectCatalog(page, {
            dept: option.value,
        });

        await page.reload();

        await expectCatalog(page, {
            dept: option.value,
        });

        await page.goBack();

        await expectCatalog(page);

        await page.goForward();

        await expectCatalog(page, {
            dept: option.value,
        });
    });

    test("recovers from an empty filtered catalog", async ({ page }) => {
        await page.goto(
            "/?min=2147483647&max=2147483647",
        );

        await expect(
            page.getByText("No se encontraron productos"),
        ).toBeVisible();

        await page.getByRole("button", {
            name: "Limpiar filtros",
            exact: true,
        }).last().click();

        await expectCatalog(page);
    });

    test("discards obsolete responses arriving out of order", async ({ page }) => {
        const catalog = await getCatalog(page);
        const department = getFacet(catalog, "dept");

        const options = department.values?.filter(
            (option) => option.quantity > 0,
        ).slice(0, 2) ?? [];

        expect(options).toHaveLength(2);

        const first = options[0]!;
        const second = options[1]!;

        // Obtenemos una respuesta real para la solicitud antigua.
        const oldResponse = await getCatalog(page, {
            dept: first.value,
        });

        let releaseOld = () => { };
        let notifyStarted = () => { };
        let notifyCompleted = () => { };

        const release = new Promise<void>((resolve) => {
            releaseOld = resolve;
        });

        const started = new Promise<void>((resolve) => {
            notifyStarted = resolve;
        });

        const completed = new Promise<void>((resolve) => {
            notifyCompleted = resolve;
        });

        await page.route("**/api/products?*", async (route) => {
            const params = new URL(
                route.request().url(),
            ).searchParams;

            if (params.get("dept") !== first.value) {
                await route.continue();
                return;
            }

            notifyStarted();

            // Retenemos la primera respuesta hasta que
            // el usuario reciba la segunda.
            await release;

            try {
                await route.fulfill({
                    status: 200,
                    json: oldResponse,
                });
            } catch {
                // React Query puede haber cancelado la
                // petición antigua mediante AbortSignal.
            } finally {
                notifyCompleted();
            }
        });

        try {
            await selectOption(page, department, first);

            await started;

            // Limpiamos el filtro mediante el control disponible,
            // mientras la primera respuesta permanece retenida.

            const panel = await openFilters(page);

            await panel.getByText("Limpiar filtros", {
                exact: true,
            }).click();

        await expect.poll(() =>
            new URL(page.url()).searchParams.has("dept"),
        ).toBe(false);

        await expect.poll(() =>
            new URL(page.url()).searchParams.has("category"),
        ).toBe(false);

        await expectCatalog(page);

        await selectOption(page, department, second);

            await expectCatalog(page, {
                dept: second.value,
            });

            // Liberamos la respuesta antigua después de
            // mostrar los resultados de la nueva consulta.
            releaseOld();

            await completed;

            await expectCatalog(page, {
                dept: second.value,
            });

            await expect.poll(() =>
                new URL(page.url()).searchParams.get("dept"),
            ).toBe(second.value);
        } finally {
            releaseOld();
        }
    });

    test("has no WCAG A or AA violations with filters loaded", async ({ page }) => {
        await openFilters(page);

        const results = await new AxeBuilder({ page })
            .withTags([
                "wcag2a",
                "wcag2aa",
                "wcag21a",
                "wcag21aa",
            ])
            .analyze();

        expect(results.violations).toEqual([]);
    });

    // =====================================================
    // DRAWER: MOBILE Y TABLET
    // =====================================================

    test("opens and closes the mobile filter drawer", async ({ page }) => {
        test.skip(
            !usesDrawer(page),
            "Only applies to drawer layouts",
        );

        const panel = await openFilters(page);

        await panel.getByRole("button", {
            name: "Cerrar filtros",
        }).click();

        await expect(panel).not.toBeVisible();
    });

    test("discards unconfirmed filter changes", async ({ page }) => {
        test.skip(!usesDrawer(page));

        const catalog = await getCatalog(page);

        const department = getFacet(catalog, "dept");
        const option = getOption(department);

        const panel = await openFilters(page);

        await getCheckbox(
            panel,
            department,
            option,
        ).check();

        expect(
            new URL(page.url()).searchParams.has("dept"),
        ).toBe(false);

        await panel.getByRole("button", {
            name: "Cerrar filtros",
        }).click();

        const reopened = await openFilters(page);

        await expect(
            getCheckbox(
                reopened,
                department,
                option,
            ),
        ).not.toBeChecked();
    });

    test("applies draft filters and closes the drawer", async ({ page }) => {
        test.skip(!usesDrawer(page));

        const catalog = await getCatalog(page);

        const department = getFacet(catalog, "dept");
        const option = getOption(department);

        const panel = await openFilters(page);

        await getCheckbox(
            panel,
            department,
            option,
        ).check();

        expect(
            new URL(page.url()).searchParams.has("dept"),
        ).toBe(false);

        await confirmFilters(page, panel);

        await expectCatalog(page, {
            dept: option.value,
        });
    });

    test("clears applied filters immediately without confirmation", async ({ page }) => {
        test.skip(!usesDrawer(page));

        const catalog = await getCatalog(page);

        const department = getFacet(catalog, "dept");
        const option = getOption(department);

        await selectOption(
            page,
            department,
            option,
        );

        await expectCatalog(page, {
            dept: option.value,
        });

        const panel = await openFilters(page);

        await panel.getByRole("button", {
            name: "Limpiar filtros",
        }).click();

        // Regresión: no debe ser necesario pulsar Filtrar.
        await expect.poll(() =>
            new URL(page.url()).searchParams.has("dept"),
        ).toBe(false);

        await panel.getByRole("button", {
            name: "Cerrar filtros",
        }).click();

        await expectCatalog(page);

        const reopened = await openFilters(page);

        await expect(
            getCheckbox(
                reopened,
                department,
                option,
            ),
        ).not.toBeChecked();
    });

    test("keeps the apply button visible while scrolling", async ({ page }) => {
        test.skip(!usesDrawer(page));

        const panel = await openFilters(page);

        const content = panel
            .getByRole("complementary")
            .locator("..");

        await content.evaluate((element) => {
            element.scrollTop = element.scrollHeight;
        });

        await expect(
            panel.getByRole("button", {
                name: "Filtrar",
                exact: true,
            }),
        ).toBeInViewport({
            ratio: 1,
        });

        await expect(
            panel.getByRole("button", {
                name: "Cerrar filtros",
            }),
        ).toBeInViewport({
            ratio: 1,
        });
    });

    test("supports keyboard dismissal and restores focus", async ({ page }) => {
        test.skip(!usesDrawer(page));

        const trigger = page.getByRole("button", {
            name: "Filtrar",
            exact: true,
        });

        await trigger.focus();
        await trigger.press("Enter");

        await expect(
            page.getByRole("dialog"),
        ).toBeVisible();

        await expect.poll(() =>
            page.evaluate(() =>
                Boolean(
                    document.activeElement?.closest("dialog"),
                ),
            ),
        ).toBe(true);

        await page.keyboard.press("Escape");

        await expect(
            page.getByRole("dialog"),
        ).not.toBeVisible();

        await expect(trigger).toBeFocused();
    });

    // =====================================================
    // SIDEBAR: DESKTOP
    // =====================================================

    test("applies desktop filters without a confirmation button", async ({ page }) => {
        test.skip(usesDrawer(page));

        const catalog = await getCatalog(page);
        const department = getFacet(catalog, "dept");

        const option = getOption(department);

        const panel = await openFilters(page);

        await getCheckbox(
            panel,
            department,
            option,
        ).click();

        await expectCatalog(page, {
            dept: option.value,
        });
    });

    test("expands and collapses filter sections using keyboard", async ({ page }) => {
        test.skip(usesDrawer(page));

        const panel = await openFilters(page);

        const section = getSection(
            panel,
            "Departamento",
        );

        const summary = section.locator("summary");

        await summary.focus();

        await expect(summary).toBeFocused();

        await summary.press("Enter");

        await expect(section).not.toHaveAttribute(
            "open",
            "",
        );

        await summary.press("Enter");

        await expect(section).toHaveAttribute(
            "open",
            "",
        );
    });
});
