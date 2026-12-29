import {
    useState,
    useEffect,
} from "react";

import {
    useQuery,
} from "@tanstack/react-query";

import {
    searchService,
} from "../services/search.service";

import {
    searchKeys,
} from "../queries/search.keys";

import {
    normalizeSearchTerm,
} from "../utils/searchParams";

const DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 3;
const MAX_PRODUCTS = 4;

// Consulta los primeros productos relevantes mientras
// el usuario escribe, sin modificar la URL de la PLP.

export function useSearchAutocomplete(
    value: string,
    enabled: boolean,
) {
    const query = normalizeSearchTerm(value);

    const [debouncedQuery, setDebouncedQuery] =
        useState("");

    useEffect(() => {
        const timeout = setTimeout(() => {
            setDebouncedQuery(query);
        }, DEBOUNCE_MS);

        return () => {
            clearTimeout(timeout);
        };
    }, [query]);

    const isActive =
        enabled &&
        query.length >= MIN_QUERY_LENGTH;

    const isReady =
        isActive &&
        debouncedQuery === query;

    const result = useQuery({
        queryKey: searchKeys.list(
            isActive ? query : "",
            1,
        ),

        queryFn: ({ signal }) =>
            searchService.search(
                query,
                1,
                signal,
            ),

        enabled: isReady,

        retry: false,
    });

    // No mostramos los resultados de una búsqueda
    // anterior mientras esperamos el debounce.

    const products =
        isReady && !result.isError
            ? result.data?.products.slice(
                0,
                MAX_PRODUCTS,
            ) ?? []
            : [];

    return {
        products,

        total:
            isReady && !result.isError
                ? result.data?.total ?? 0
                : 0,

        isLoading:
            isActive &&
            (!isReady || result.isPending),

        isError:
            isReady && result.isError,

        isActive,

        query,
    };
}