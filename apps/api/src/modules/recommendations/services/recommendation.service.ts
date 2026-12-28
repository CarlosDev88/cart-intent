import {
    recommendationResponseSchema,
    type Recommendation,
    type RecommendationQuery,
    type RecommendationResponse,
} from "@cart-intent/shared";

import {
    cartService,
} from "../../cart/services/cart.service.js";

import {
    loadProductSummaries,
} from "../../catalog/services/product.service.js";

import {
    embeddingService,
} from "../../../infrastructure/embeddings/embedding.service.js";

import {
    EMBEDDING_MODEL_ID,
} from "../../../infrastructure/embeddings/embedding.config.js";

import {
    recommendationRepository,
    type IntentSimilarity,
} from "../repositories/recommendation.repository.js";

import {
    rankRecommendationCandidates,
} from "./recommendation-ranking.service.js";

// Error de negocio cuando el producto consultado
// desde la PDP no existe o está desactivado.

export class RecommendationError extends Error {

    readonly code = "PRODUCT_NOT_FOUND";

    constructor() {
        super("El producto no está disponible.");
        this.name = "RecommendationError";
    }
}

// Devuelve una respuesta válida cuando no existe
// suficiente información para generar recomendaciones.

function emptyResponse(): RecommendationResponse {
    return recommendationResponseSchema.parse({
        recommendations: [],
        recommendationMode: "none",
    });
}

export const recommendationService = {

    async recommend(
        input: RecommendationQuery,
    ): Promise<RecommendationResponse> {

        // 1. Recuperar el carrito cuando se proporciona
        // un identificador de OrderForm.

        const cart = input.orderFormId
            ? await cartService.getById(input.orderFormId)
            : null;

        // Excluimos todos los productos del carrito,
        // incluso aquellos que dejaron de estar disponibles.

        const excludedProductIds = new Set<string>();

        // Solo los productos disponibles aportan señales
        // para identificar una intención de compra.

        const contextProductIds = new Set<string>();

        for (const item of cart?.items ?? []) {

            excludedProductIds.add(item.productId);

            if (item.available) {
                contextProductIds.add(item.productId);
            }
        }

        // 2. Agregar el producto consultado desde la PDP.

        if (input.productId) {
            contextProductIds.add(input.productId);
            excludedProductIds.add(input.productId);
        }

        if (!contextProductIds.size) {
            return emptyResponse();
        }

        // 3. Recuperar los productos activos del contexto.

        const contextProducts =
            await recommendationRepository.findContextProducts(
                [...contextProductIds],
            );

        if (
            input.productId &&
            !contextProducts.some(
                (product) => product.id === input.productId,
            )
        ) {
            throw new RecommendationError();
        }

        if (!contextProducts.length) {
            return emptyResponse();
        }

        const activeContextIds = contextProducts.map(
            (product) => product.id,
        );

        // 4. Identificar intenciones que coincidan
        // con al menos un indicador fuerte.
        //
        // No ejecutamos inferencia si no existen
        // intenciones respaldadas por reglas explícitas.

        const intents =
            await recommendationRepository.findMatchingIntents(
                activeContextIds,
            );

        if (!intents.length) {
            return emptyResponse();
        }

        // 5. Construir el texto contextual y generar
        // su representación vectorial.

        const contextText = contextProducts
            .map((product) => product.name)
            .join(". ");

        let similarities: IntentSimilarity[] = [];

        let vector: number[] | undefined;

        try {
            vector = await embeddingService.encodeQuery(
                contextText,
            );
        } catch {
            // Si el modelo falla, conservamos las
            // recomendaciones basadas en reglas.

            console.warn(
                "Embedding model unavailable. Using recommendation rules.",
            );
        }

        if (vector) {
            similarities =
                await recommendationRepository.findIntentSimilarities(
                    vector,
                    EMBEDDING_MODEL_ID,
                );
        }

        // 6. Combinar los indicadores y la afinidad
        // semántica utilizando el algoritmo de ranking.

        const ranked = rankRecommendationCandidates(
            intents,
            similarities,
            activeContextIds,
            [...excludedProductIds],
        );

        if (!ranked.length) {
            return emptyResponse();
        }

        // 7. Recuperar la información comercial de los
        // productos recomendados reutilizando el catálogo.

        const products = await loadProductSummaries(
            ranked.map((item) => item.productId),
        );

        const productsById = new Map(
            products.map((product) => [
                product.id,
                product,
            ]),
        );

        const contextById = new Map(
            contextProducts.map((product) => [
                product.id,
                product.name,
            ]),
        );

        // 8. Construir la respuesta conservando el ranking.
        // Generamos una explicación basada en los productos
        // que realmente activaron la intención.

        const recommendations: Recommendation[] =
            ranked.flatMap((item) => {

                const product = productsById.get(
                    item.productId,
                );

                if (!product || !product.available) {
                    return [];
                }

                const anchorNames =
                    item.anchorProductIds
                        .flatMap((id) => {
                            const name = contextById.get(id);

                            return name ? [name] : [];
                        })
                        .slice(0, 2);

                return [{
                    product,

                    intentKey: item.intentKey,
                    intentName: item.intentName,

                    reasonLabel:
                        `Complementa ${anchorNames.join(" y ")}`,

                    score: item.score,
                }];
            });

        if (!recommendations.length) {
            return emptyResponse();
        }

        const semanticIntentIds = new Set(
            similarities
                .filter((item) =>
                    Number.isFinite(item.similarity),
                )
                .map((item) => item.intentId),
        );

        const usesSemanticRanking = ranked.some(
            (item) =>
                semanticIntentIds.has(item.intentId) &&
                recommendations.some(
                    (recommendation) =>
                        recommendation.product.id === item.productId,
                ),
        );

        // 9. Validar el contrato compartido antes
        // de devolver la respuesta al frontend.

        return recommendationResponseSchema.parse({
            recommendations,

            recommendationMode: usesSemanticRanking
                ? "hybrid"
                : "rules",
        });
    },
};