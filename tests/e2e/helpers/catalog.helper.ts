import {
    expect,
    type Page,
    type Locator,
} from "@playwright/test";

interface CatalogOption {
    value: string;
    label: string;
    quantity: number;
    selected: boolean;
    parentValue?: string | null;
    depth?: number;
}

interface CatalogFilter {
    key: string;
    label: string;
    type: string;
    values?: CatalogOption[];
    range?: {
        min: number;
        max: number;
    } | null;
}

interface CatalogResponse {
    products: {
        id: string;
        name: string;
        price: number | null;
    }[];
    filters: CatalogFilter[];
    total: number;
    page: number;
    totalPages: number;
}

// Consulta directamente el backend para obtener los resultados
// que posteriormente deben coincidir con lo presentado en la PLP.

export async function getCatalog(
    page: Page,
    query: Record<string, string> = {},
): Promise<CatalogResponse> {
    const params = new URLSearchParams(query);

    const response = await page.request.get(
        `/api/products?${params.toString()}`,
    );

    expect(response.ok()).toBeTruthy();

    return await response.json() as CatalogResponse;
}

export function getFacet(
    catalog: CatalogResponse,
    key: string,
): CatalogFilter {
    const facet = catalog.filters.find(
        (filter) => filter.key === key,
    );

    if (!facet) {
        throw new Error(`Filter not found: ${key}`);
    }

    return facet;
}

export function getOption(
    facet: CatalogFilter,
    value?: string,
): CatalogOption {
    const option = facet.values?.find(
        (item) =>
            item.quantity > 0 &&
            (value === undefined || item.value === value),
    );

    if (!option) {
        throw new Error(
            `Option not found: ${facet.key} / ${value ?? "any"}`,
        );
    }

    return option;
}

export function usesDrawer(page: Page): boolean {
    return (page.viewportSize()?.width ?? 1440) < 1024;
}

// Obtiene el panel correspondiente a la resolución actual.

export async function openFilters(
    page: Page,
): Promise<Locator> {
    if (usesDrawer(page)) {
        const dialog = page.getByRole("dialog");

        if (!(await dialog.isVisible())) {
            await page.getByRole("button", {
                name: "Filtrar",
                exact: true,
            }).click();
        }

        await expect(dialog).toBeVisible();

        return dialog;
    }

    const sidebar = page.getByRole("complementary", {
        name: "Filtros del catálogo",
    });

    await expect(sidebar).toBeVisible();

    return sidebar;
}

export async function confirmFilters(
    page: Page,
    panel: Locator,
): Promise<void> {
    if (!usesDrawer(page)) return;

    await panel.getByRole("button", {
        name: "Filtrar",
        exact: true,
    }).click();

    await expect(panel).not.toBeVisible();
}

function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Localiza las opciones dentro de su sección correspondiente.
// No depende de las clases generadas por CSS Modules.

export function getSection(
    panel: Locator,
    label: string,
): Locator {
    return panel.locator("details").filter({
        has: panel.page().locator("summary").filter({
            hasText: new RegExp(
                `^${escapeRegex(label)}$`,
            ),
        }),
    });
}

export function getCheckbox(
    panel: Locator,
    facet: CatalogFilter,
    option: CatalogOption,
): Locator {
    return getSection(panel, facet.label)
        .getByRole("checkbox", {
            name: new RegExp(
                `^${escapeRegex(option.label)} \\(\\d+\\)$`,
            ),
        });
}

export async function selectOption(
    page: Page,
    facet: CatalogFilter,
    option: CatalogOption,
): Promise<void> {
    const panel = await openFilters(page);

    await getCheckbox(
        panel,
        facet,
        option,
    ).click();

    await confirmFilters(page, panel);
}

// Verifica los resultados comerciales reales, no solamente
// el número de tarjetas presentadas.

export async function expectCatalog(
    page: Page,
    query: Record<string, string> = {},
): Promise<void> {
    const expected = await getCatalog(page, query);

    await expect(
        page.getByText(
            `${expected.total} resultados`,
            { exact: true },
        ),
    ).toBeVisible();

    if (expected.products.length === 0) {
        await expect(
            page.getByText("No se encontraron productos"),
        ).toBeVisible();

        return;
    }

    const links = page
        .getByRole("list", {
            name: "Listado de productos",
        })
        .getByRole("link");

    await expect(links).toHaveCount(
        expected.products.length,
    );

    // También comprobamos que sean los productos correctos
    // y que conserven el orden devuelto por el backend.

    await expect.poll(async () =>
        links.evaluateAll((elements) =>
            elements.map((element) =>
                element.getAttribute("href"),
            ),
        ),
    ).toEqual(
        expected.products.map(
            (product) => `/producto/${product.id}`,
        ),
    );
}