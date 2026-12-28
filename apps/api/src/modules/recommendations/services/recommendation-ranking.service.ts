import type {
    MatchingIntent,
    IntentSimilarity,
} from "../repositories/recommendation.repository.js";

const COMPLEMENT_WEIGHT = 0.60;
const SEMANTIC_WEIGHT = 0.30;

export const RECOMMENDATION_LIMIT = 5;

export interface RankedRecommendation {
    productId: string;
    intentId: string;
    intentKey: string;
    intentName: string;
    anchorProductIds: string[];
    score: number;
}

// Mantiene las puntuaciones dentro del rango de 0 a 1.

function normalizeScore(value: number): number {
    if (!Number.isFinite(value)) {
        return 0;
    }

    return Math.max(0, Math.min(1, value));
}

// Calcula la fuerza de los indicadores encontrados.
//
// Un indicador fuerte permite activar la intención.
// Los indicadores adicionales aumentan su relevancia,
// pero limitamos la acumulación para evitar que una
// intención domine únicamente por tener muchos productos.

function calculateAnchorScore(
    weights: number[],
): number {

    const totalWeight = weights.reduce(
        (total, weight) =>
            total + normalizeScore(weight),
        0,
    );

    return normalizeScore(totalWeight / 2);
}

// Combina la evidencia de complementariedad con
// la similitud semántica del contexto.
//
// Si el modelo no está disponible, utiliza solamente
// la puntuación basada en las relaciones explícitas.

function calculateScore(
    complementScore: number,
    similarity: number | undefined,
): number {

    if (
        similarity === undefined ||
        !Number.isFinite(similarity)
    ) {
        return complementScore;
    }

    return (
        complementScore * COMPLEMENT_WEIGHT +
        normalizeScore(similarity) * SEMANTIC_WEIGHT
    ) / (
            COMPLEMENT_WEIGHT + SEMANTIC_WEIGHT
        );
}

// Ordena recomendaciones utilizando reglas de
// complementariedad y afinidad semántica.
//
// Excluye los productos que ya forman parte del contexto
// y conserva únicamente la mejor recomendación cuando
// un producto aparece en varias intenciones.

export function rankRecommendationCandidates(
    intents: MatchingIntent[],
    similarities: IntentSimilarity[],
    contextProductIds: string[],
    excludedProductIds: string[] = [],
): RankedRecommendation[] {

    if (!contextProductIds.length) {
        return [];
    }

    const contextIds = new Set(contextProductIds);

    const excludedIds = new Set([
        ...contextProductIds,
        ...excludedProductIds,
    ]);

    const similarityByIntent = new Map(
        similarities.map((item) => [
            item.intentId,
            item.similarity,
        ]),
    );

    const recommendations =
        new Map<string, RankedRecommendation>();

    for (const intent of intents) {

        // Recuperamos solamente los indicadores
        // que están presentes en el contexto actual.

        const anchors = intent.products.filter(
            (product) =>
                product.role === "ANCHOR" &&
                contextIds.has(product.productId),
        );

        // La intención necesita al menos un indicador fuerte.
        // La similitud semántica no puede activarla por sí sola.

        const hasStrongAnchor = anchors.some(
            (product) => product.weight >= 1,
        );

        if (!hasStrongAnchor) {
            continue;
        }

        const anchorScore = calculateAnchorScore(
            anchors.map((product) => product.weight),
        );

        const similarity =
            similarityByIntent.get(intent.id);

        const complements = intent.products.filter(
            (product) =>
                product.role === "COMPLEMENT" &&
                !excludedIds.has(product.productId),
        );

        for (const complement of complements) {

            const complementScore =
                anchorScore *
                normalizeScore(complement.weight);

            const score = calculateScore(
                complementScore,
                similarity,
            );

            const candidate: RankedRecommendation = {
                productId: complement.productId,
                intentId: intent.id,
                intentKey: intent.key,
                intentName: intent.name,

                anchorProductIds: anchors.map(
                    (product) => product.productId,
                ),

                score,
            };

            const previous = recommendations.get(
                candidate.productId,
            );

            // Conservamos la intención que proporciona
            // la mayor relevancia para ese complemento.

            if (
                !previous ||
                candidate.score > previous.score ||
                (
                    candidate.score === previous.score &&
                    candidate.intentKey.localeCompare(
                        previous.intentKey,
                    ) < 0
                )
            ) {
                recommendations.set(
                    candidate.productId,
                    candidate,
                );
            }
        }
    }

    // Orden determinista para obtener resultados
    // consistentes ante puntuaciones iguales.

    return [...recommendations.values()]
        .sort(
            (a, b) =>
                b.score - a.score ||
                a.productId.localeCompare(b.productId),
        )
        .slice(0, RECOMMENDATION_LIMIT);
}