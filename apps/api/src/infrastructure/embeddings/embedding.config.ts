//archivo de configuracion de embedding

export const EMBEDDING_MODEL = "Xenova/multilingual-e5-small";

export const EMBEDDING_REVISION =
    "761b726dd34fb83930e26aab4e9ac3899aa1fa78";

export const EMBEDDING_DIMENSIONS = 384;

export const EMBEDDING_DTYPE = "q8";

export const EMBEDDING_MODEL_ID =
    `${EMBEDDING_MODEL}@${EMBEDDING_REVISION}:${EMBEDDING_DTYPE}`;

export const EMBEDDING_CACHE_DIR =
    process.env.EMBEDDING_CACHE_DIR ??
    "/pnpm/store/cart-intent-models";