import { orderFormParamsSchema } from "@cart-intent/shared";

const ORDER_FORM_PARAM = "orderFormId";

// Recupera y valida el identificador del carrito desde la URL.

export function readOrderFormId(
    params: URLSearchParams,
): string | null {
    const values = params.getAll(ORDER_FORM_PARAM);

    if (values.length !== 1) return null;

    const result = orderFormParamsSchema.safeParse({
        orderFormId: values[0],
    });

    return result.success
        ? result.data.orderFormId
        : null;
}

// Actualiza el identificador conservando los demás
// parámetros de búsqueda, filtros y paginación.

export function writeOrderFormId(
    params: URLSearchParams,
    orderFormId: string | null,
): URLSearchParams {
    const nextParams = new URLSearchParams(params);

    if (orderFormId === null) {
        nextParams.delete(ORDER_FORM_PARAM);

        return nextParams;
    }

    const result = orderFormParamsSchema.parse({
        orderFormId,
    });

    nextParams.set(
        ORDER_FORM_PARAM,
        result.orderFormId,
    );

    return nextParams;
}

// Conserva el carrito al navegar entre páginas internas.
// También conserva los filtros propios de la página destino.

export function withOrderFormId(
    path: string,
    orderFormId: string | null,
): string {
    const url = new URL(
        path,
        "https://cart-intent.invalid",
    );

    const params = writeOrderFormId(
        url.searchParams,
        orderFormId,
    );

    const search = params.toString();

    return (
        url.pathname +
        (search ? `?${search}` : "") +
        url.hash
    );
}