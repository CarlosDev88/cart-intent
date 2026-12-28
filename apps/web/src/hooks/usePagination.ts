import { useSearchParams } from "react-router-dom";

import { productListQuerySchema } from "@cart-intent/shared";

// La URL es la fuente de verdad de la paginación.
// No necesitamos duplicar la página actual en un estado local.

export function usePagination() {
    const [searchParams, setSearchParams] = useSearchParams();

    const pageValues = searchParams.getAll("page");

    // Reutilizamos la validación del backend.
    // Si la página es inválida, mostramos la primera.
    const result = productListQuerySchema.safeParse({
        page: pageValues.length > 1
            ? pageValues
            : pageValues[0],
    });

    const page = result.success
        ? result.data.page
        : 1;

    function setPage(nextPage: number): void {
        const validation = productListQuerySchema.safeParse({
            page: String(nextPage),
        });

        if (!validation.success) return;

        // Conservamos los demás parámetros de la URL.
        // Esto permitirá incorporar los filtros posteriormente.
        setSearchParams((currentParams) => {
            const nextParams = new URLSearchParams(currentParams);

            if (nextPage === 1) {
                nextParams.delete("page");
            } else {
                nextParams.set("page", String(nextPage));
            }

            return nextParams;
        });
    }

    return {
        page,
        setPage,
    };
}