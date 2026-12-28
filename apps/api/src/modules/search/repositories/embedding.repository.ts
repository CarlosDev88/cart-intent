import { prisma } from "../../../infrastructure/database/prisma.js";

interface SaveEmbeddingInput {
    productId: string;
    modelId: string;
    contentHash: string;
    vector: number[];
}

export const embeddingRepository = {
    // Consultamos los campos necesarios para construir
    // el texto que será vectorizado.
    // Consulta los productos que serán vectorizados.
    findProducts() {
        return prisma.product.findMany({
            where: { isActive: true },
            orderBy: { id: "asc" },
            select: {
                id: true,
                name: true,
                description: true,
                specifications: true,
                brand: {
                    select: { name: true },
                },
                category: {
                    select: { name: true },
                },
                skus: {
                    where: { isActive: true },
                    select: { attributes: true },
                },
            },
        });
    },

    // consulta cuáles ya fueron vectorizados y permite detectar cambios.
    async findHashes(modelId: string) {
        const embeddings = await prisma.productEmbedding.findMany({
            where: { modelId },
            select: {
                productId: true,
                contentHash: true,
            },
        });

        return new Map<string, string>(
            embeddings.map((item) => [
                item.productId,
                item.contentHash,
            ]),
        );
    },

    // Guarda un nuevo vector o actualiza el vector del producto.
    async save(input: SaveEmbeddingInput): Promise<void> {
        const vector = JSON.stringify(input.vector);

        await prisma.$executeRaw`
            INSERT INTO product_embeddings (
                product_id,
                model_id,
                content_hash,
                embedding,
                updated_at
            )
            VALUES (
                ${input.productId}::uuid,
                ${input.modelId},
                ${input.contentHash},
                ${vector}::vector,
                CURRENT_TIMESTAMP
            )
            ON CONFLICT (product_id, model_id)
            DO UPDATE SET
                content_hash = EXCLUDED.content_hash,
                embedding = EXCLUDED.embedding,
                updated_at = CURRENT_TIMESTAMP
        `;
    },
};