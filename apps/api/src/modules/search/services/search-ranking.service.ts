import { SEARCH_RANKING } from "../config/search-ranking.config.js";

import type {
    LexicalMatch,
    SemanticMatch,
} from "../repositories/search.repository.js";

interface RankedMatch {
    productId: string;
    name: string;
    score: number;
    exactMatch: boolean;
}

// Eliminamos las coincidencias textuales demasiado débiles.
export function getRelevantLexicalMatches(
    matches: LexicalMatch[],
): LexicalMatch[] {
    return matches.filter(
        (match) =>
            match.exactMatch ||
            match.score >= SEARCH_RANKING.minLexicalScore,
    );
}

// Combina la relevancia textual y semántica.
export function rankSearchCandidates(
    lexicalMatches: LexicalMatch[],
    semanticMatches: SemanticMatch[],
    allowSemanticOnly = true,
): RankedMatch[] {
    const relevantLexical = getRelevantLexicalMatches(lexicalMatches);

    const semanticById = new Map(
        semanticMatches.map((match) => [
            match.productId,
            match.similarity,
        ]),
    );

    let results: RankedMatch[];

    if (relevantLexical.length > 0) {
        const maxLexicalScore = Math.max(
            ...relevantLexical.map((match) => match.score),
            0.000001,
        );

        results = relevantLexical.map((match) => {
            const lexicalScore = match.score / maxLexicalScore;
            const similarity = semanticById.get(match.productId);

            const score = similarity === undefined
                ? lexicalScore
                : (
                    lexicalScore * SEARCH_RANKING.lexicalWeight
                    + Math.max(0, Math.min(1, similarity))
                    * SEARCH_RANKING.semanticWeight
                );

            return {
                productId: match.productId,
                name: match.name,
                score,
                exactMatch: match.exactMatch,
            };
        });
    } else if (allowSemanticOnly) {
        results = semanticMatches
            .filter(
                (match) =>
                    match.similarity >=
                    SEARCH_RANKING.minSemanticSimilarity,
            )
            .map((match) => ({
                productId: match.productId,
                name: match.name,
                score: match.similarity,
                exactMatch: false,
            }));
    } else {
        results = [];
    }

    return results.sort(
        (a, b) =>
            Number(b.exactMatch) - Number(a.exactMatch)
            || b.score - a.score
            || a.productId.localeCompare(b.productId),
    );
}