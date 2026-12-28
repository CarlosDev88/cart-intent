import {
    useQuery,
    keepPreviousData,
} from "@tanstack/react-query";

import type {
    FilterQuery,
    ProductSort,
} from "@cart-intent/shared";

import { catalogService } from "../services/catalog.service";
import { catalogKeys } from "../queries/catalog.keys";

// Gestiona las consultas del catálogo según la página,
// los filtros y el ordenamiento seleccionados.
//
// Conservamos temporalmente los datos anteriores mientras
// se resuelve la nueva consulta.
//
// La PLP muestra un estado de carga para evitar presentar
// productos correspondientes a una selección anterior.

export function useProducts(
    page: number,
    filters: FilterQuery = {},
    sort: ProductSort = "default",
) {
    return useQuery({
        queryKey: catalogKeys.list(
            page,
            filters,
            sort,
        ),

        queryFn: ({ signal }) =>
            catalogService.getProducts(
                page,
                signal,
                filters,
                sort,
            ),

        placeholderData: keepPreviousData,
    });
}