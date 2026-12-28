// Identificamos las consultas del catálogo.
// Cada página tiene su propia entrada en la caché.

export const catalogKeys = {
    all: ["catalog"] as const,

    list: (page: number) =>
        ["catalog", "products", { page }] as const,
};