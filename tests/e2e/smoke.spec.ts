import { test, expect } from "@playwright/test";

test.describe("CartIntent infrastructure", () => {
    test("frontend loads successfully", async ({ page }) => {
        const response = await page.goto("/");

        expect(response?.status()).toBe(200);

        await expect(
            page.locator("#root"),
        ).toBeVisible();
    });

    test("backend health endpoint is available", async ({ request }) => {
        const response = await request.get(
            "http://api:3000/health",
        );

        expect(response.status()).toBe(200);

        expect(await response.json()).toEqual({
            status: "ok",
            service: "cart-intent-api",
        });
    });
});