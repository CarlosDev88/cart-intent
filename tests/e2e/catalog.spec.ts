import { test, expect } from "@playwright/test";

test.describe("Product catalog", () => {
    test("allows browsing products and navigating to product detail", async ({ page }) => {
        await page.goto("/");

        const grid = page.getByRole("list", {
            name: "Listado de productos",
        });

        await expect(
            grid.getByRole("listitem"),
        ).toHaveCount(20);

        await expect(
            page.getByText("Página 1 de 25"),
        ).toBeVisible();

        // Navegamos a la segunda página.
        await page.getByRole("button", {
            name: "Siguiente",
        }).click();

        await expect(page).toHaveURL(/\?page=2$/);

        await expect(
            page.getByText("Página 2 de 25"),
        ).toBeVisible();

        await expect(
            grid.getByRole("listitem"),
        ).toHaveCount(20);

        // Verificamos el historial del navegador.
        await page.goBack();

        await expect(
            page.getByText("Página 1 de 25"),
        ).toBeVisible();

        // Navegamos al detalle de un producto.
        const productName = await grid.getByRole("link").first().getByRole("heading").innerText();
        await grid.getByRole("link").first().click();

        await expect(page).toHaveURL(/\/producto\/[a-f0-9-]+$/);

        await expect(
            page.getByRole("heading", {
                name: productName, level: 1,
            }),
        ).toBeVisible();
    });
});
