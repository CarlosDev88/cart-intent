import { prisma } from "../../../infrastructure/database/prisma.js";

import { parseSearchQuery } from "../services/query-parser.service.js";

export interface LexicalMatch {
    productId: string;
    name: string;
    score: number;
    exactMatch: boolean;
}

export interface SemanticMatch {
    productId: string;
    name: string;
    similarity: number;
}

// hace dos tipos de búsqueda sobre los productos de la base de datos.
// La primera es una búsqueda textual, donde buscamos coincidencias
// entre las palabras ingresadas por el usuario y los campos
// del producto, dando mayor importancia al nombre.

// La segunda es una búsqueda semántica, donde se compara el vector
// de la consulta del usuario con los vectores de los productos
// ya almacenados en PostgreSQL.
//
// Cada búsqueda devuelve los productos encontrados con su
// respectiva puntuación de relevancia. despues, el servicio
// combina ambas puntuaciones para ordenar los resultados.

export const searchRepository = {
    // Búsqueda textual utilizando PostgreSQL Full Text Search.
    async findLexicalMatches(
        query: string,
        identityOnly = false,
    ): Promise<LexicalMatch[]> {

        const { normalized, terms, searchTerms } =
            parseSearchQuery(query);

        if (!terms.length) {
            return [];
        }

        return prisma.$queryRaw<LexicalMatch[]>`
            WITH search_query AS (
                SELECT to_tsquery('spanish', ${searchTerms}) AS terms
            ),
            documents AS (
                SELECT
                    p.id,
                    p.name,
                    translate(
                        lower(p.name),
                        'áéíóúüñ', 'aeiouun'
                    ) AS normalized_name,
                     to_tsvector(
                        'spanish',
                        translate(
                            lower(concat_ws(' ', p.name, c.name)),
                            'áéíóúüñ', 'aeiouun'
                        )
                    ) AS identity_document,

                    setweight(
                        to_tsvector(
                            'spanish',
                            translate(
                                lower(p.name),
                                'áéíóúüñ', 'aeiouun'
                            )
                        ), 'A'
                    )
                    ||
                    setweight(
                        to_tsvector(
                            'spanish',
                            translate(
                                lower(concat_ws(' ', b.name, c.name)),
                                'áéíóúüñ', 'aeiouun'
                            )
                        ), 'B'
                    )
                    ||
                    setweight(
                        to_tsvector(
                            'spanish',
                            translate(
                                lower(concat_ws(
                                    ' ',
                                    p.description,
                                    p.specifications::text,
                                    sku_data.attributes
                                )),
                                'áéíóúüñ', 'aeiouun'
                            )
                        ), 'C'
                    ) AS document

                FROM products p
                LEFT JOIN brands b ON b.id = p.brand_id
                JOIN categories c ON c.id = p.category_id

                LEFT JOIN LATERAL (
                    SELECT string_agg(s.attributes::text, ' ')
                        AS attributes
                    FROM skus s
                    WHERE s.product_id = p.id
                      AND s.is_active = true
                ) sku_data ON true

                WHERE p.is_active = true
            )
            SELECT
                d.id AS "productId",
                d.name,
                ts_rank(d.document, q.terms)::double precision
                    AS score,
                d.normalized_name = ${normalized}
                    AS "exactMatch"
            FROM documents d
            CROSS JOIN search_query q
            WHERE (
                NOT ${identityOnly}
                AND (
                    d.document @@ q.terms
                    OR d.normalized_name = ${normalized}
                )
            )
            OR (
                ${identityOnly}
                AND d.identity_document @@ q.terms
            )
            ORDER BY "exactMatch" DESC, score DESC, d.id
                    `;
    },

    // Búsqueda vectorial mediante similitud.
    async findSemanticMatches(
        vector: number[],
        modelId: string,
    ): Promise<SemanticMatch[]> {
        const queryVector = JSON.stringify(vector);

        return prisma.$queryRaw<SemanticMatch[]>`
            SELECT
                p.id AS "productId",
                p.name,
                1 - (e.embedding <=> ${queryVector}::vector)
                    AS similarity
            FROM product_embeddings e
            JOIN products p ON p.id = e.product_id
            WHERE e.model_id = ${modelId}
              AND p.is_active = true
            ORDER BY similarity DESC, p.id
        `;
    },
};