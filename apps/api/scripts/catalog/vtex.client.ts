import { setTimeout as delay } from "node:timers/promises";
import { catalogConfig } from "./catalog.config.js";

type CatalogSource = (typeof catalogConfig.sources)[number];

const MAX_RETRIES = 2;

export async function fetchProducts(
    source: CatalogSource,
    departmentId: number,
    offset = 0,
    limit: number = catalogConfig.pageSize,
): Promise<unknown[]> {
    const url = new URL(
        "/api/catalog_system/pub/products/search",
        source.baseUrl,
    );

    url.searchParams.set("fq", `C:/${departmentId}/`);
    url.searchParams.set("_from", String(offset));
    url.searchParams.set("_to", String(offset + limit - 1));

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        await delay(catalogConfig.requestDelayMs);

        let response: Response;

        try {
            response = await fetch(url, {
                headers: {
                    Accept: "application/json",
                },
                signal: AbortSignal.timeout(
                    catalogConfig.requestTimeoutMs,
                ),
            });
        } catch (error) {
            if (attempt === MAX_RETRIES) {
                throw error;
            }

            await delay(2000 * 2 ** attempt);
            continue;
        }

        if (response.status === 204) {
            return [];
        }

        if (response.ok) {
            const products: unknown = await response.json();

            if (!Array.isArray(products)) {
                throw new Error("Invalid VTEX product response");
            }

            return products;
        }

        const retryable =
            response.status === 429 || response.status >= 500;

        if (!retryable || attempt === MAX_RETRIES) {
            throw new Error(
                `${source.name}: HTTP ${response.status}`,
            );
        }

        const retryAfter = response.headers.get("retry-after");

        const waitMs = retryAfter
            ? /^\d+$/.test(retryAfter)
                ? Number(retryAfter) * 1000
                : Date.parse(retryAfter) - Date.now()
            : 2000 * 2 ** attempt;

        if (Number.isFinite(waitMs) && waitMs > 30000) {
            throw new Error(`${source.name}: retry window too long`);
        }

        await delay(
            Number.isFinite(waitMs)
                ? Math.max(1000, waitMs)
                : 2000 * 2 ** attempt,
        );
    }

    throw new Error(`${source.name}: request failed`);
}
