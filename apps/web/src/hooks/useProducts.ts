import {
    useQuery,
    keepPreviousData,
} from "@tanstack/react-query";

import type {
    FilterQuery,
    ProductSort,
    ProductListResponse,
    SearchResponse,
} from "@cart-intent/shared";

import {
    catalogService,
} from "../services/catalog.service";

import {
    searchService,
} from "../services/search.service";

import { catalogKeys } from "../queries/catalog.keys";
import { searchKeys } from "../queries/search.keys";

// Centraliza las consultas de productos.
//
// Sin término de búsqueda consultamos el catálogo.
// Con término de búsqueda utilizamos el motor híbrido.
//
// Ambos servicios comparten los filtros, el ordenamiento
// y la paginación, pero mantienen cachés independientes.
//
// AbortSignal permite cancelar solicitudes obsoletas
// al cambiar el contexto de la consulta.

export function useProducts(
    page: number,
    filters: FilterQuery = {},
    sort: ProductSort = "default",
    query = "",
) {
    const isSearch = query.length > 0;

    return useQuery<ProductListResponse | SearchResponse>({
        queryKey: isSearch
            ? searchKeys.list(
                query,
                page,
                filters,
                sort,
            )
            : catalogKeys.list(
                page,
                filters,
                sort,
            ),

        queryFn: ({ signal }) =>
            isSearch
                ? searchService.search(
                    query,
                    page,
                    signal,
                    filters,
                    sort,
                )
                : catalogService.getProducts(
                    page,
                    signal,
                    filters,
                    sort,
                ),

        placeholderData: keepPreviousData,
    });
}