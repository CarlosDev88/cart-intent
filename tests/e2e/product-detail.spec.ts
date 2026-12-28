import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

import {
    getCatalog,
    expectCatalog,
    getFacet,
} from "./helpers/catalog.helper";

import {
    createProductDetail,
    createVariantProduct,
} from "../../apps/web/src/test/fixtures/product-detail.fixture";

type Detail = ReturnType<typeof createProductDetail>;

type Summary = {
    id: string;
    name: string;
    available: boolean;
    skuCount: number;
};

const productList = (page: Page) =>
    page.getByRole("list", { name: "Listado de productos" });

const quantity = (page: Page) =>
    page.getByRole("spinbutton", { name: "Cantidad" });

const plus = (page: Page) =>
    page.getByRole("button", { name: "Aumentar cantidad" });

const minus = (page: Page) =>
    page.getByRole("button", { name: "Disminuir cantidad" });

const size = (page: Page, value: string) =>
    page.getByRole("button", {
        name: `Talla ${value}`,
        exact: true,
    });

const color = (page: Page, value: string) =>
    page.getByRole("button", {
        name: `Color ${value}`,
        exact: true,
    });

async function findRealProduct(
    page: Page,
    variant: boolean,
): Promise<Detail> {
    let totalPages = 1;

    for (let index = 1; index <= totalPages; index++) {
        const response = await page.request.get(
            `/api/products?page=${index}`,
        );

        expect(response.ok()).toBeTruthy();

        const data = await response.json() as {
            products: Summary[];
            totalPages: number;
        };

        totalPages = data.totalPages;

        const product = data.products.find((item) =>
            item.available &&
            (variant ? item.skuCount > 1 : item.skuCount === 1),
        );

        if (!product) continue;

        const detail = await page.request.get(
            `/api/products/${product.id}`,
        );

        expect(detail.ok()).toBeTruthy();

        return await detail.json() as Detail;
    }

    throw new Error(
        "No real product found for the requested SKU scenario",
    );
}

async function mockDetail(page: Page, detail: Detail) {
    await page.route(
        `**/api/products/${detail.id}`,
        (route) => route.fulfill({
            status: 200,
            json: detail,
        }),
    );

    // Imagen sintetica para evitar dependencias externas.
    await page.route("https://example.test/**", (route) =>
        route.fulfill({
            status: 200,
            contentType: "image/png",
            body: Buffer.from(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jB/0AAAAASUVORK5CYII=",
                "base64",
            ),
        }),
    );

    await page.goto(`/producto/${detail.id}`);

    await expect(page.getByRole("heading", {
        name: detail.name,
        level: 1,
    })).toBeVisible();
}

async function chooseMockVariant(
    page: Page,
    selectedColor = "#FF0000",
    selectedSize = "M",
) {
    await color(page, selectedColor).click();
    await size(page, selectedSize).click();
}

async function expectNoOverflow(page: Page) {
    const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        page: document.documentElement.scrollWidth,
    }));

    expect(dimensions.page)
        .toBeLessThanOrEqual(dimensions.viewport + 1);
}

test.describe("Product detail", () => {
    test("navigates from the PLP and loads real product data", async ({ page }) => {
        await page.goto("/");
        await expectCatalog(page);

        const link = productList(page).getByRole("link").first();

        const name = await link.getByRole("heading").innerText();
        const href = await link.getAttribute("href");

        expect(href).toBeTruthy();

        await link.click();

        await expect(page.getByRole("heading", {
            name,
            level: 1,
        })).toBeVisible();

        const response = await page.request.get(
            `/api/products/${href!.split("/").at(-1)}`,
        );

        expect(response.ok()).toBeTruthy();

        const detail = await response.json() as Detail;

        expect(detail.name).toBe(name);
    });

    test("returns to the previous filters, sort, view and page", async ({ page }) => {
        const catalog = await getCatalog(page);

        const department = getFacet(catalog, "dept")
            .values?.find((option) => option.quantity > 20);

        expect(
            department,
            "Seed must contain a department with at least 21 products",
        ).toBeDefined();

        const query = {
            dept: department!.value,
            page: "2",
            sort: "price-asc",
        };

        const params = new URLSearchParams({
            ...query,
            view: "list",
        });

        await page.goto(`/?${params}`);
        await expectCatalog(page, query);

        const previous = new URL(page.url()).search;

        await productList(page).getByRole("link").first().click();

        const back = page.getByRole("link", {
            name: "Volver a resultados",
        });

        await expect(back).toBeVisible();
        await back.click();

        await expect.poll(
            () => new URL(page.url()).search,
        ).toBe(previous);

        await expectCatalog(page, query);

        await expect(page.getByRole("button", {
            name: "Vista listado",
        })).toHaveAttribute("aria-pressed", "true");
    });

    test("automatically uses the SKU of a real single-SKU product", async ({ page }) => {
        const detail = await findRealProduct(page, false);

        await page.goto(`/producto/${detail.id}`);

        await expect(page.getByRole("heading", {
            name: detail.name,
            level: 1,
        })).toBeVisible();

        await expect(quantity(page)).toBeEnabled();

        await expect(page.getByRole("button", {
            name: /^Talla /,
        })).toHaveCount(0);

        await expect(page.getByRole("button", {
            name: "Agregar al carrito",
        })).toBeDisabled();
    });

    test("selects an available variant from a real multi-SKU product", async ({ page }) => {
        const detail = await findRealProduct(page, true);

        await page.goto(`/producto/${detail.id}`);

        await expect(page.getByRole("heading", {
            name: detail.name,
            level: 1,
        })).toBeVisible();

        const sku = detail.skus.find((item) => item.stock > 0)!;

        const direct = page.getByRole("combobox", {
            name: "Variante",
        });

        if (await direct.count()) {
            await direct.selectOption(sku.id);
        } else {
            const colorValue = sku.attributes.color?.[0]?.trim();
            const sizeValue = sku.attributes.size?.[0]?.trim();

            if (colorValue) {
                const option = color(page, colorValue);

                if (await option.count()) {
                    if (await option.getAttribute("aria-pressed") !== "true") {
                        await option.click();
                    }
                }
            }

            if (sizeValue) {
                const option = size(page, sizeValue);

                if (await option.count()) {
                    if (await option.getAttribute("aria-pressed") !== "true") {
                        await option.click();
                    }
                }
            }
        }

        await expect(quantity(page)).toBeEnabled();

        if (sku.reference) {
            await expect(page.getByText(
                `Referencia: ${sku.reference}`,
                { exact: true },
            )).toBeVisible();
        }
    });

    test("blocks invalid variant combinations and resets an incompatible size", async ({ page }) => {
        await mockDetail(page, createVariantProduct());

        await color(page, "#245395").click();

        await expect(size(page, "M")).toBeDisabled();
        await expect(size(page, "L")).toBeDisabled();

        await size(page, "S").click();

        await expect(quantity(page)).toBeEnabled();

        await color(page, "#FF0000").click();

        await expect(quantity(page)).toBeDisabled();
        await expect(size(page, "S")).toBeDisabled();
        await expect(size(page, "M")).toBeEnabled();
    });

    test("updates commercial data and gallery when changing the SKU", async ({ page }) => {
        const product = createVariantProduct();

        await mockDetail(page, product);
        await chooseMockVariant(page);

        await expect(page.getByText(/9\.000/)).toBeVisible();
        await expect(page.getByText(/12\.000/)).toBeVisible();
        await expect(page.getByText("Referencia: REF-3")).toBeVisible();

        await expect(page.getByRole("img", {
            name: product.name,
        })).toHaveAttribute(
            "src",
            product.skus[2]!.images[0]!.url,
        );

        await size(page, "L").click();

        await expect(page.getByText(/10\.000/)).toBeVisible();
        await expect(page.getByText("Referencia: REF-4")).toBeVisible();

        await expect(page.getByRole("img", {
            name: product.name,
        })).toHaveAttribute(
            "src",
            product.skus[3]!.images[0]!.url,
        );
    });

    test("enforces stock limits and resets quantity on variant changes", async ({ page }) => {
        await mockDetail(page, createVariantProduct());
        await chooseMockVariant(page);

        await expect(minus(page)).toBeDisabled();

        await plus(page).click();
        await plus(page).click();

        await expect(quantity(page)).toHaveValue("3");
        await expect(plus(page)).toBeDisabled();

        await quantity(page).fill("4");

        await expect(page.getByText(
            "Ingresa una cantidad entre 1 y 3",
        )).toBeVisible();

        await size(page, "L").click();

        await expect(quantity(page)).toHaveValue("1");
        await expect(plus(page)).toBeDisabled();
    });

    test("switches gallery images and zoom", async ({ page }) => {
        const product = createProductDetail();

        await mockDetail(page, product);

        const zoom = page.getByRole("button", {
            name: "Ampliar imagen",
        });

        await zoom.click();

        await expect(zoom)
            .toHaveAttribute("aria-pressed", "true");

        await page.getByRole("button", {
            name: "Mostrar imagen 2",
        }).click();

        await expect(zoom)
            .toHaveAttribute("aria-pressed", "false");

        await expect(page.getByRole("img", {
            name: product.name,
        })).toHaveAttribute(
            "src",
            product.skus[0]!.images[1]!.url,
        );
    });

    test("opens and closes the description and specification accordions", async ({ page }) => {
        await mockDetail(page, createProductDetail());

        const description = page.getByText(
            "Descripcion de prueba.",
            { exact: true },
        );

        await expect(description).toBeVisible();

        await page.getByText("Descripción del producto", {
            exact: true,
        }).click();

        await expect(description).not.toBeVisible();

        await page.getByText("Características", {
            exact: true,
        }).click();

        await expect(page.getByText("Nacional", {
            exact: true,
        })).toBeVisible();

        await page.getByText("Características", {
            exact: true,
        }).click();

        await expect(page.getByText("Nacional", {
            exact: true,
        })).not.toBeVisible();
    });

    test("handles a nonexistent product without crashing", async ({ page }) => {
        const missingId = "99999999-9999-4999-8999-999999999999";

        const response = await page.request.get(
            `/api/products/${missingId}`,
        );

        expect(response.status()).toBe(404);

        await page.goto(`/producto/${missingId}`);

        await expect(page.getByText(
            "Producto no encontrado",
            { exact: true },
        )).toBeVisible();

        await page.getByRole("link", {
            name: "Volver a resultados",
        }).click();

        await expect(page.getByRole("heading", {
            name: "Todos los productos",
        })).toBeVisible();
    });

    test("loads a directly accessed product again after reload", async ({ page }) => {
        const product = await findRealProduct(page, false);

        await page.goto(`/producto/${product.id}`);

        const heading = page.getByRole("heading", {
            name: product.name,
            level: 1,
        });

        await expect(heading).toBeVisible();

        await page.reload();

        await expect(heading).toBeVisible();

        await expect(page.getByRole("link", {
            name: "Volver a resultados",
        })).toHaveAttribute("href", "/");
    });

    test("uses responsive gallery and information layouts without horizontal overflow", async ({ page }) => {
        await mockDetail(page, createVariantProduct());

        const gallery = page.getByRole("region", {
            name: "Imágenes del producto",
        });

        const info = page.getByRole("region", {
            name: "Información del producto",
        });

        const galleryBox = await gallery.boundingBox();
        const informationBox = await info.boundingBox();

        expect(galleryBox).not.toBeNull();
        expect(informationBox).not.toBeNull();

        if ((page.viewportSize()?.width ?? 1440) >= 768) {
            expect(informationBox!.x)
                .toBeGreaterThan(galleryBox!.x);
        } else {
            expect(informationBox!.y)
                .toBeGreaterThan(galleryBox!.y);
        }

        await chooseMockVariant(page);
        await expectNoOverflow(page);
    });

    test("has no WCAG A or AA violations", async ({ page }) => {
        await mockDetail(page, createVariantProduct());
        await chooseMockVariant(page);

        await page.getByText("Características", {
            exact: true,
        }).click();

        const result = await new AxeBuilder({ page })
            .withTags([
                "wcag2a",
                "wcag2aa",
                "wcag21a",
                "wcag21aa",
            ])
            .analyze();

        expect(result.violations).toEqual([]);
    });
});
