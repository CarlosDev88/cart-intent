import { useSearchParams } from "react-router-dom";

import {
    productSortSchema,
    type ProductSort,
} from "@cart-intent/shared";

export type CatalogView = "grid" | "list";

// Gestiona el ordenamiento y el tipo de vista del catálogo.
//
// La URL es la única fuente de verdad, evitando duplicar
// estos valores mediante estados locales.
//
// Los valores inválidos o duplicados utilizan la
// configuración predeterminada.

export function useCatalogToolbar() {
    const [searchParams, setSearchParams] = useSearchParams();

    const sortValues = searchParams.getAll("sort");
    const viewValues = searchParams.getAll("view");

    const parsedSort = productSortSchema.safeParse(
        sortValues.length === 1
            ? sortValues[0]
            : undefined,
    );

    const sort: ProductSort = parsedSort.success
        ? parsedSort.data
        : "default";

    const view: CatalogView =
        viewValues.length === 1 &&
            viewValues[0] === "list"
            ? "list"
            : "grid";

    // Cambiar el ordenamiento modifica los resultados
    // de cada página, por lo que regresamos a la primera.

    function setSort(nextSort: ProductSort): void {
        if (nextSort === sort) return;

        setSearchParams((currentParams) => {
            const nextParams = new URLSearchParams(
                currentParams,
            );

            if (nextSort === "default") {
                nextParams.delete("sort");
            } else {
                nextParams.set("sort", nextSort);
            }

            nextParams.delete("page");

            return nextParams;
        });
    }

    // Cambiar la vista únicamente modifica la presentación.
    // Conservamos la página, los filtros y el ordenamiento.

    function setView(nextView: CatalogView): void {
        if (nextView === view) return;

        setSearchParams((currentParams) => {
            const nextParams = new URLSearchParams(
                currentParams,
            );

            if (nextView === "grid") {
                nextParams.delete("view");
            } else {
                nextParams.set("view", nextView);
            }

            return nextParams;
        });
    }

    return {
        sort,
        view,
        setSort,
        setView,
    };
}