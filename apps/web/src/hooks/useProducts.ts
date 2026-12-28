import {
    useQuery,
    keepPreviousData,
} from "@tanstack/react-query";

import type { FilterQuery } from "@cart-intent/shared";

import { catalogService } from "../services/catalog.service";
import { catalogKeys } from "../queries/catalog.keys";

// Conservamos temporalmente las opciones de filtros anteriores
// mientras se resuelve la siguiente consulta.
//
// La PLP mostrará un estado de carga en lugar de presentar
// productos correspondientes a una selección anterior.

export function useProducts(
    page: number,
    filters: FilterQuery = {},
) {
    return useQuery({
        queryKey: catalogKeys.list(page, filters),

        queryFn: ({ signal }) =>
            catalogService.getProducts(
                page,
                signal,
                filters,
            ),

        placeholderData: keepPreviousData,
    });
}