import { useSearchParams } from "react-router-dom";

import {
    filterQuerySchema,
    type FilterQuery,
} from "@cart-intent/shared";

import {
    parseFilterParams,
    writeFilterParams,
    toggleFilterOption,
    type OptionFilterKey,
} from "../utils/filterParams";

// La URL almacena los filtros aplicados.
// Al modificarlos, regresamos a la primera página.

export function useCatalogFilters() {
    const [searchParams, setSearchParams] = useSearchParams();

    const filters = parseFilterParams(searchParams);

    const hasFilters =
        writeFilterParams(filters).toString() !== "";

    // Aplica un conjunto completo de filtros.
    // También será utilizado por el drawer móvil.

    function applyFilters(nextFilters: FilterQuery): boolean {
        const params = writeFilterParams(
            nextFilters,
            searchParams,
        );

        const rawFilters = Object.fromEntries(
            [...new Set(params.keys())].map((key) => {
                const values = params.getAll(key);

                return [
                    key,
                    values.length === 1
                        ? values[0]
                        : values,
                ];
            }),
        );

        const validation = filterQuerySchema.safeParse(rawFilters);

        if (!validation.success) return false;

        // No reiniciamos la página si la selección no cambió.
        if (params.toString() === searchParams.toString()) {
            return true;
        }

        // Al cambiar filtros debemos consultar desde la página 1.
        params.delete("page");

        setSearchParams(params);

        return true;
    }

    function toggleOption(
        key: OptionFilterKey,
        value: string,
    ): boolean {
        return applyFilters(
            toggleFilterOption(filters, key, value),
        );
    }

    function clearFilters(): boolean {
        return applyFilters({});
    }

    return {
        filters,
        hasFilters,
        applyFilters,
        toggleOption,
        clearFilters,
    };
}