import {
    expect,
    type Page,
} from "@playwright/test";

interface ProductSummary {
    id: string;
    name: string;
    available: boolean;
    skuCount: number;
    defaultSkuId: string | null;
}

interface Sku {
    id: string;
    name: string;
    price: number;
    stock: number;
    attributes: Record<string, string[]>;
}

export interface CartProduct {
    product: ProductSummary;
    sku: Sku;
    page: number;
}

interface CatalogResponse {
    products: ProductSummary[];
    totalPages: number;
}

interface ProductDetail {
    skus: Sku[];
}

interface OrderForm {
    orderFormId: string;
    totalQuantity: number;
    value: number;

    items: {
        skuId: string;
        productId: string;
        quantity: number;
        price: number;
        lineTotal: number;
        stock: number;
        available: boolean;
    }[];
}

interface ExpectedItem {
    sku: Sku;
    quantity: number;
}

async function listProducts(
    page: Page,
    number: number,
): Promise<CatalogResponse> {
    const response = await page.request.get(
        `/api/products?page=${number}`,
    );

    expect(response.ok()).toBeTruthy();

    return await response.json() as CatalogResponse;
}

async function getDetail(
    page: Page,
    id: string,
): Promise<ProductDetail> {
    const response = await page.request.get(
        `/api/products/${id}`,
    );

    expect(response.ok()).toBeTruthy();

    return await response.json() as ProductDetail;
}

// Selecciona productos reales con inventario suficiente.
// No depende de UUID concretos del catálogo de pruebas.

export async function findSingleProducts(
    page: Page,
    count = 1,
    minimumStock = 3,
    startPage = 1,
): Promise<CartProduct[]> {
    const products: CartProduct[] = [];

    let totalPages = startPage;

    for (
        let number = startPage;
        number <= totalPages;
        number++
    ) {
        const catalog = await listProducts(page, number);

        totalPages = catalog.totalPages;

        for (const product of catalog.products) {
            if (
                !product.available ||
                product.skuCount !== 1 ||
                !product.defaultSkuId
            ) {
                continue;
            }

            const detail = await getDetail(page, product.id);

            const sku = detail.skus.find(
                (item) =>
                    item.id === product.defaultSkuId &&
                    item.stock >= minimumStock,
            );

            if (!sku) continue;

            products.push({
                product,
                sku,
                page: number,
            });

            if (products.length === count) {
                return products;
            }
        }
    }

    throw new Error(
        `Cannot find ${count} products with sufficient stock.`,
    );
}

export async function findSingleProduct(
    page: Page,
    minimumStock = 3,
    startPage = 1,
): Promise<CartProduct> {
    const products = await findSingleProducts(
        page,
        1,
        minimumStock,
        startPage,
    );

    return products[0]!;
}

// Seleccionamos un producto cuyo color y talla permiten
// resolver dos SKU distintos e inequívocos.

export async function findVariantProduct(page: Page) {
    let totalPages = 1;

    for (
        let number = 1;
        number <= totalPages;
        number++
    ) {
        const catalog = await listProducts(page, number);

        totalPages = catalog.totalPages;

        for (const product of catalog.products) {
            if (
                !product.available ||
                product.skuCount < 2 ||
                product.defaultSkuId
            ) {
                continue;
            }

            const detail = await getDetail(page, product.id);

            const combinations = detail.skus.map((sku) =>
                JSON.stringify([
                    sku.attributes.color,
                    sku.attributes.size,
                ]),
            );

            const resolvable = detail.skus.every(
                (sku) =>
                    sku.attributes.color?.length === 1 &&
                    sku.attributes.size?.length === 1,
            ) && new Set(combinations).size === detail.skus.length;

            if (!resolvable) continue;

            const available = detail.skus.filter(
                (sku) => sku.stock > 0,
            );

            if (available.length >= 2) {
                return {
                    product,
                    page: number,
                    first: available[0]!,
                    second: available[1]!,
                };
            }
        }
    }

    throw new Error(
        "Cannot find a product with two selectable variants.",
    );
}

export async function selectVariant(
    page: Page,
    sku: Sku,
) {
    // Esperamos la informacion del producto antes de
    // consultar los controles de seleccion de variantes.

    await expect(productInformation(page)).toBeVisible();

    const color = sku.attributes.color?.[0]?.trim();
    const size = sku.attributes.size?.[0]?.trim();

    if (color) {
        const control = page.getByRole("button", {
            name: `Color ${color}`,
            exact: true,
        });

        if (await control.count()) {
            await control.click();
        }
    }

    if (size) {
        const control = page.getByRole("button", {
            name: `Talla ${size}`,
            exact: true,
        });

        if (await control.count()) {
            await control.click();
        }
    }

    await expect(
        productInformation(page).getByRole("button", {
            name: "Agregar al carrito",
        }),
    ).toBeEnabled();
}

export function getCartId(page: Page): string | null {
    return new URL(page.url())
        .searchParams.get("orderFormId");
}

export async function requireCartId(
    page: Page,
): Promise<string> {
    await expect.poll(() => getCartId(page))
        .not.toBeNull();

    const id = getCartId(page);

    if (!id) {
        throw new Error("Missing order form identifier.");
    }

    return id;
}

export function cartTrigger(page: Page) {
    return page.locator("#cart-trigger");
}

export async function expectCounter(
    page: Page,
    quantity: number,
) {
    await expect(cartTrigger(page)).toHaveAttribute(
        "aria-label",
        `Carrito, ${quantity} unidades`,
    );
}

export function miniCart(page: Page) {
    return page.getByRole("dialog", {
        name: "Tu carrito",
    });
}

export function productCard(
    page: Page,
    productId: string,
) {
    return page
        .getByRole("list", {
            name: "Listado de productos",
        })
        .getByRole("article")
        .filter({
            has: page.locator(
                `a[href^="/producto/${productId}"]`,
            ),
        });
}

export function productInformation(page: Page) {
    return page.getByRole("region", {
        name: "Información del producto",
    });
}

export function cartLine(
    page: Page,
    productId: string,
) {
    return miniCart(page)
        .getByRole("article")
        .filter({
            has: page.locator(
                `a[href^="/producto/${productId}"]`,
            ),
        });
}

export async function openCart(page: Page) {
    if (!(await miniCart(page).isVisible())) {
        await cartTrigger(page).click();
    }

    await expect(miniCart(page)).toBeVisible();
}

export async function closeCart(page: Page) {
    await miniCart(page).getByRole("button", {
        name: "Cerrar carrito",
    }).click();

    await expect(miniCart(page)).not.toBeVisible();
}

export async function goToProductList(
    page: Page,
    number: number,
    orderFormId?: string,
) {
    const params = new URLSearchParams();

    if (number > 1) {
        params.set("page", String(number));
    }

    if (orderFormId) {
        params.set("orderFormId", orderFormId);
    }

    const query = params.toString();

    await page.goto(query ? `/?${query}` : "/");

    await expect(
        page.getByRole("list", {
            name: "Listado de productos",
        }),
    ).toBeVisible();
}

export async function addFromList(
    page: Page,
    product: CartProduct,
) {
    await productCard(
        page,
        product.product.id,
    ).getByRole("button", {
        name: "Agregar al carrito",
    }).click();

    await expect(miniCart(page)).toBeVisible();

    return await requireCartId(page);
}

export async function fetchOrderForm(
    page: Page,
    id: string,
): Promise<OrderForm> {
    const response = await page.request.get(
        `/api/cart/${id}`,
    );

    expect(response.ok()).toBeTruthy();

    return await response.json() as OrderForm;
}

// Verifica las cantidades y los valores persistidos
// realmente por el backend, no solo el estado visual.

export async function expectOrderForm(
    page: Page,
    id: string,
    expected: ExpectedItem[],
) {
    const expectedItems = expected.map(
        ({ sku, quantity }) => ({
            skuId: sku.id,
            quantity,
            price: sku.price,
            lineTotal: sku.price * quantity,
        }),
    ).sort((a, b) =>
        a.skuId.localeCompare(b.skuId),
    );

    const value = expectedItems.reduce(
        (total, item) => total + item.lineTotal,
        0,
    );

    const totalQuantity = expectedItems.reduce(
        (total, item) => total + item.quantity,
        0,
    );

    await expect.poll(async () => {
        const cart = await fetchOrderForm(page, id);

        return {
            orderFormId: cart.orderFormId,
            value: cart.value,
            totalQuantity: cart.totalQuantity,

            items: cart.items.map((item) => ({
                skuId: item.skuId,
                quantity: item.quantity,
                price: item.price,
                lineTotal: item.lineTotal,
            })).sort((a, b) =>
                a.skuId.localeCompare(b.skuId),
            ),
        };
    }).toEqual({
        orderFormId: id,
        value,
        totalQuantity,
        items: expectedItems,
    });

    await expectCounter(page, totalQuantity);
}

export async function expectSubtotal(
    page: Page,
    value: number,
) {
    const formatted = new Intl.NumberFormat(
        "es-CO",
        {
            maximumFractionDigits: 0,
        },
    ).format(value);

    const summary = miniCart(page)
        .getByText("Subtotal", { exact: true })
        .last()
        .locator("..");

    await expect(summary).toContainText(formatted);
}

// Permite preparar un caso de inventario sin incrementar
// manualmente cientos de unidades desde la interfaz.

export async function createCartWithQuantity(
    page: Page,
    sku: Sku,
    quantity: number,
): Promise<string> {
    const created = await page.request.post("/api/cart");

    expect(created.ok()).toBeTruthy();

    const cart = await created.json() as OrderForm;

    const updated = await page.request.patch(
        `/api/cart/${cart.orderFormId}/items/${sku.id}`,
        {
            data: { quantity },
        },
    );

    expect(updated.ok()).toBeTruthy();

    return cart.orderFormId;
}
