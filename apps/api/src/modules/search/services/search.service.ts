import {
    PRODUCT_PAGE_SIZE,
    searchResponseSchema,
    type SearchQuery,
    type SearchResponse,
} from "@cart-intent/shared";

import { loadProductSummaries } from
    "../../catalog/services/product.service.js";

import { filterService } from
    "../../filters/services/filter.service.js";

import { embeddingService } from
    "../../../infrastructure/embeddings/embedding.service.js";

import { EMBEDDING_MODEL_ID } from
    "../../../infrastructure/embeddings/embedding.config.js";

import {
    searchRepository,
    type SemanticMatch,
} from "../repositories/search.repository.js";

import { getRelaxedSearchQuery } from
    "./query-parser.service.js";

import {
    getRelevantLexicalMatches,
    rankSearchCandidates,
} from "./search-ranking.service.js";

export const searchService = {
    async search(input: SearchQuery): Promise<SearchResponse> {
        const { q, page, ...filters } = input;

        // 1. Buscar coincidencias textuales relevantes.
        let lexicalMatches = getRelevantLexicalMatches(
            await searchRepository.findLexicalMatches(q),
        );

        let searchMode: SearchResponse["searchMode"] = "lexical";
        let matchMode: SearchResponse["matchMode"] = "strict";

        // 2. Si no encontramos resultados, buscar alternativas.
        const relaxedQuery = lexicalMatches.length === 0
            ? getRelaxedSearchQuery(q)
            : null;

        if (relaxedQuery) {
            lexicalMatches = getRelevantLexicalMatches(
                await searchRepository.findLexicalMatches(
                    relaxedQuery,
                    true,
                ),
            );

            if (lexicalMatches.length > 0) {
                matchMode = "relaxed";
            }
        }

        // 3. No ofrecemos resultados exclusivamente semánticos
        // si no encontramos el tipo de producto solicitado
        // en una búsqueda que ya hemos flexibilizado.
        const allowSemanticOnly = relaxedQuery === null;

        let semanticMatches: SemanticMatch[] = [];

        if (lexicalMatches.length > 0 || allowSemanticOnly) {
            let vector: number[] | undefined;

            try {
                vector = await embeddingService.encodeQuery(q);
            } catch {
                // Si falla el modelo, mantenemos la búsqueda textual.
                console.warn(
                    "Embedding model unavailable. Using lexical search.",
                );
            }

            if (vector) {
                semanticMatches =
                    await searchRepository.findSemanticMatches(
                        vector,
                        EMBEDDING_MODEL_ID,
                    );

                if (semanticMatches.length > 0) {
                    searchMode = "hybrid";
                }
            }
        }

        // 4. Ordenar los resultados por relevancia.
        const ranked = rankSearchCandidates(
            lexicalMatches,
            semanticMatches,
            allowSemanticOnly,
        );

        if (ranked.length === 0) {
            matchMode = "none";
        } else if (lexicalMatches.length === 0) {
            matchMode = "semantic";
        }

        // 5. Aplicamos los filtros sobre todos los productos
        // encontrados por el buscador, conservando el orden
        // de relevancia calculado anteriormente.
        //
        // También obtenemos las opciones de filtros disponibles
        // antes de realizar la paginación.

        const filtered = await filterService.resolve(
            filters,
            ranked.map((item) => item.productId),
        );

        // 6. Paginar los resultados después de aplicar los filtros.
        // De esta forma devolvemos hasta 20 productos que cumplen
        // tanto la búsqueda como los filtros seleccionados.

        const from = (page - 1) * PRODUCT_PAGE_SIZE;

        const ids = filtered.productIds.slice(
            from,
            from + PRODUCT_PAGE_SIZE,
        );

        // 7. Recuperar los datos comerciales de los productos.
        // Reutilizamos el servicio del catálogo para conservar
        // el orden y mostrar el precio e imagen del SKU elegible.

        const products = await loadProductSummaries(
            ids,
            filtered.matchedSkuIds,
        );

        // 8. Validar la respuesta incluyendo productos,
        // filtros disponibles y datos de paginación.

        return searchResponseSchema.parse({
            products,
            filters: filtered.filters,
            total: filtered.total,
            page,
            pageSize: PRODUCT_PAGE_SIZE,
            totalPages: Math.ceil(
                filtered.total / PRODUCT_PAGE_SIZE,
            ),
            searchMode,
            matchMode,
        });
    },
};