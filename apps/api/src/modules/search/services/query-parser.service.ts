import { SEARCH_SYNONYMS } from "../config/search-synonyms.config.js";
import { SEARCH_COLOR_TERMS } from "../config/search-attributes.config.js";

// Normalizamos la consulta y ampliamos las palabras
// utilizando los sinónimos configurados.
export function parseSearchQuery(query: string) {
    const normalized = query
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

    const terms = normalized.match(/[\p{L}\p{N}]+/gu) ?? [];

    const expandedTerms = terms.map((term) => {
        const synonyms = SEARCH_SYNONYMS.find(
            (group) => group.some((word) => word === term),
        );

        if (!synonyms) {
            return term;
        }

        return `(${synonyms.join(" | ")})`;
    });

    return {
        normalized,
        terms,
        searchTerms: expandedTerms.join(" & "),
    };
}

// Construye una consulta alternativa sin los colores,
// conservando los demás conceptos de la búsqueda.
export function getRelaxedSearchQuery(
    query: string,
): string | null {
    const { terms } = parseSearchQuery(query);

    const essentialTerms = terms.filter(
        (term) => !SEARCH_COLOR_TERMS.has(term),
    );

    const hasKnownProduct = essentialTerms.some((term) =>
        SEARCH_SYNONYMS.some((group) =>
            group.some((word) => word === term),
        ),
    );

    if (
        !hasKnownProduct ||
        essentialTerms.length === terms.length
    ) {
        return null;
    }

    return essentialTerms.join(" ");
}