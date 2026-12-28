import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";


const { pipelineMock, extractorMock } = vi.hoisted(() => ({
    pipelineMock: vi.fn(),
    extractorMock: vi.fn(),
}));

vi.mock("@huggingface/transformers", () => ({
    pipeline: pipelineMock,
    env: {},
}));

import { EMBEDDING_DIMENSIONS } from
    "../../../infrastructure/embeddings/embedding.config.js";

// Simulamos el modelo de embeddings para verificar la generación
// y validación de vectores sin descargar el modelo ni ejecutar
// operaciones reales de inferencia.
//
// También comprobamos que el modelo se cargue una sola vez,
// evitando inicializarlo en cada búsqueda del usuario.

describe("Embedding service", () => {
    let embeddingService: typeof import(
        "../../../infrastructure/embeddings/embedding.service.js"
    )["embeddingService"];

    beforeEach(async () => {
        vi.resetModules();
        vi.resetAllMocks();

        extractorMock.mockResolvedValue({
            dims: [1, EMBEDDING_DIMENSIONS],
            data: new Float32Array(EMBEDDING_DIMENSIONS)
                .fill(0.05),
        });

        pipelineMock.mockResolvedValue(extractorMock);

        const module = await import(
            "../../../infrastructure/embeddings/embedding.service.js"
        );

        embeddingService = module.embeddingService;
    });

    it("generates a vector with 384 dimensions", async () => {
        const vector = await embeddingService.encodeQuery(
            "tenis deportivos rojos",
        );

        expect(vector).toHaveLength(384);
        expect(Array.isArray(vector)).toBe(true);
    });

    it("uses the query prefix for search queries", async () => {
        await embeddingService.encodeQuery("arroz");

        expect(extractorMock).toHaveBeenCalledWith(
            "query: arroz",
            {
                pooling: "mean",
                normalize: true,
            },
        );
    });

    it("uses the passage prefix for product descriptions", async () => {
        await embeddingService.encodeProduct(
            "Arroz Diana de 500 gramos",
        );

        expect(extractorMock).toHaveBeenCalledWith(
            "passage: Arroz Diana de 500 gramos",
            {
                pooling: "mean",
                normalize: true,
            },
        );
    });

    it("returns only finite numeric values", async () => {
        const vector = await embeddingService.encodeQuery(
            "lentejas",
        );

        expect(
            vector.every((value) => Number.isFinite(value)),
        ).toBe(true);
    });

    it("loads the embedding model only once", async () => {
        await embeddingService.encodeQuery("arroz");
        await embeddingService.encodeQuery("leche");
        await embeddingService.encodeProduct("Nevera Haceb");

        expect(pipelineMock).toHaveBeenCalledTimes(1);
        expect(extractorMock).toHaveBeenCalledTimes(3);
    });

    it("shares model initialization between concurrent requests", async () => {
        await Promise.all([
            embeddingService.encodeQuery("arroz"),
            embeddingService.encodeQuery("leche"),
            embeddingService.encodeQuery("lentejas"),
        ]);

        expect(pipelineMock).toHaveBeenCalledTimes(1);
        expect(extractorMock).toHaveBeenCalledTimes(3);
    });

    it("rejects vectors with incorrect dimensions", async () => {
        extractorMock.mockResolvedValueOnce({
            dims: [1, 100],
            data: new Float32Array(100),
        });

        await expect(
            embeddingService.encodeQuery("arroz"),
        ).rejects.toThrow();
    });

    it.each([NaN, Infinity, -Infinity])(
        "rejects invalid numeric values: %s",
        async (invalidValue) => {
            const data = new Float32Array(
                EMBEDDING_DIMENSIONS,
            ).fill(0.05);

            data[0] = invalidValue;

            extractorMock.mockResolvedValueOnce({
                dims: [1, EMBEDDING_DIMENSIONS],
                data,
            });

            await expect(
                embeddingService.encodeQuery("arroz"),
            ).rejects.toThrow();
        },
    );

    it("propagates model initialization errors", async () => {
        pipelineMock.mockRejectedValueOnce(
            new Error("Model unavailable"),
        );

        await expect(
            embeddingService.encodeQuery("arroz"),
        ).rejects.toThrow("Model unavailable");
    });

    it("allows model initialization to be retried after failure", async () => {
        pipelineMock.mockRejectedValueOnce(
            new Error("Model unavailable"),
        );

        await expect(
            embeddingService.encodeQuery("arroz"),
        ).rejects.toThrow();

        const vector = await embeddingService.encodeQuery(
            "arroz",
        );

        expect(vector).toHaveLength(384);
        expect(pipelineMock).toHaveBeenCalledTimes(2);
    });
});