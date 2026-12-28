import {
    pipeline,
    env,
    type FeatureExtractionPipeline,
} from "@huggingface/transformers";

import {
    EMBEDDING_MODEL,
    EMBEDDING_REVISION,
    EMBEDDING_DIMENSIONS,
    EMBEDDING_DTYPE,
    EMBEDDING_CACHE_DIR,
} from "./embedding.config.js";

env.cacheDir = EMBEDDING_CACHE_DIR;

let extractorPromise: Promise<FeatureExtractionPipeline> | undefined;

// Cargamos el modelo una sola vez y lo reutilizamos.
function getExtractor(): Promise<FeatureExtractionPipeline> {
    if (!extractorPromise) {
        extractorPromise = pipeline(
            "feature-extraction",
            EMBEDDING_MODEL,
            {
                revision: EMBEDDING_REVISION,
                device: "cpu",
                dtype: EMBEDDING_DTYPE,
            },
        ).catch((error) => {
            extractorPromise = undefined;
            throw error;
        });
    }

    return extractorPromise;
}

// Convertimos un texto en un vector normalizado.
async function encode(text: string): Promise<number[]> {
    const extractor = await getExtractor();

    const output = await extractor(text, {
        pooling: "mean",
        normalize: true,
    });

    if (!(output.data instanceof Float32Array)) {
        throw new Error("Invalid embedding data type");
    }

    const vector = Array.from(output.data);

    if (
        vector.length !== EMBEDDING_DIMENSIONS ||
        !vector.every(Number.isFinite)
    ) {
        throw new Error("Invalid embedding vector");
    }

    return vector;
}

export const embeddingService = {
    // Vectoriza los productos que guardaremos en PostgreSQL.
    encodeProduct(text: string): Promise<number[]> {
        return encode(`passage: ${text}`);
    },

    // Vectoriza lo que el usuario escribe en el buscador.
    encodeQuery(text: string): Promise<number[]> {
        return encode(`query: ${text}`);
    },
};