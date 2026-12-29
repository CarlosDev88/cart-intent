import {
    useLocation,
    useNavigate,
} from "react-router-dom";

import { useCart } from "./useCart";

import {
    readSearchTerm,
    createSearchPath,
} from "../utils/searchParams";

// Gestiona exclusivamente la navegación del buscador.
//
// El término confirmado siempre procede de la URL.
// No realiza solicitudes directamente ni mantiene
// una copia independiente del contexto comercial.

export function useCatalogSearch() {
    const location = useLocation();
    const navigate = useNavigate();

    const { orderFormId } = useCart();

    const params = new URLSearchParams(
        location.search,
    );

    const isCatalog =
        location.pathname === "/" ||
        location.pathname === "/s";

    const query = isCatalog
        ? readSearchTerm(params)
        : "";

    function submitSearch(value: string): void {
        const destination = createSearchPath(
            value,
            orderFormId,
            params.get("view"),
        );

        const currentPath =
            location.pathname + location.search;

        if (destination === currentPath) {
            return;
        }

        void navigate(destination);
    }

    function clearSearch(): void {
        submitSearch("");
    }

    return {
        query,

        // Identifica el contexto del campo de búsqueda.
        // No cambia al modificar filtros o paginación.

        searchKey: `${location.pathname}:${query}`,

        submitSearch,
        clearSearch,
    };
}