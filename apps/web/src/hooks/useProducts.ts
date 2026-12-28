import { useQuery } from "@tanstack/react-query";

import { catalogService } from "../services/catalog.service";
import { catalogKeys } from "../queries/catalog.keys";

// Centraliza la consulta de productos y delega en React Query
// la gestión de caché, carga, errores y cancelación de solicitudes.

export function useProducts(page: number) {
    return useQuery({
        queryKey: catalogKeys.list(page),

        queryFn: ({ signal }) =>
            catalogService.getProducts(page, signal),
    });
}