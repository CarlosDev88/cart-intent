import {
    searchQuerySchema,
} from "@cart-intent/shared";

import { writeOrderFormId } from "./cartParams";

// Reutilizamos la validación compartida con el backend.

export function normalizeSearchTerm(
    value: string,
): string {
    const result =
        searchQuerySchema.shape.q.safeParse(value);

    return result.success
        ? result.data
        : "";
}

// Recupera el término confirmado desde la URL.
// Ignora parámetros inválidos o duplicados.

export function readSearchTerm(
    params: URLSearchParams,
): string {
    const values = params.getAll("q");

    if (values.length !== 1) {
        return "";
    }

    return normalizeSearchTerm(values[0]);
}

// Una búsqueda nueva inicia un contexto comercial nuevo.
//
// Reiniciamos filtros, ordenamiento y paginación.
// Conservamos el carrito y la preferencia de vista.

export function createSearchPath(
    value: string,
    orderFormId: string | null,
    view: string | null = null,
): string {
    const query = normalizeSearchTerm(value);

    const params = new URLSearchParams();

    if (query) {
        params.set("q", query);
    }

    if (view === "list") {
        params.set("view", view);
    }

    const nextParams = writeOrderFormId(
        params,
        orderFormId,
    );

    const pathname = query
        ? "/s"
        : "/";

    const search = nextParams.toString();

    return pathname +
        (search ? `?${search}` : "");
}