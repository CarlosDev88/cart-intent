import { createHash } from "node:crypto";

import { prisma } from "../../src/infrastructure/database/prisma.js";

import {
    embeddingService,
} from "../../src/infrastructure/embeddings/embedding.service.js";

import {
    EMBEDDING_MODEL_ID,
} from "../../src/infrastructure/embeddings/embedding.config.js";

interface ExistingEmbedding {
    intentId: string;
    contentHash: string;
}

// Genera una representación vectorial de cada intención.
// Utiliza el nombre y la descripción como documento semántico.
//
// El hash permite identificar intenciones modificadas
// y evitar generar nuevamente vectores existentes.

async function main(): Promise<void> {

    const intents = await prisma.shoppingIntent.findMany({
        where: {
            isActive: true,
        },

        select: {
            id: true,
            name: true,
            description: true,
        },

        orderBy: {
            key: "asc",
        },
    });

    if (intents.length === 0) {
        throw new Error(
            "Shopping intents must be initialized first",
        );
    }

    // Recuperamos los hashes asociados al modelo actual.

    const existing =
        await prisma.$queryRaw<ExistingEmbedding[]>`
            SELECT
                intent_id AS "intentId",
                content_hash AS "contentHash"
            FROM shopping_intent_embeddings
            WHERE model_id = ${EMBEDDING_MODEL_ID}
        `;

    const existingHashes = new Map(
        existing.map((item) => [
            item.intentId,
            item.contentHash,
        ]),
    );

    let generated = 0;
    let skipped = 0;

    console.log(
        `Shopping intents to process: ${intents.length}`,
    );

    for (const intent of intents) {

        const text =
            `${intent.name}. ${intent.description}`;

        const contentHash = createHash("sha256")
            .update(text)
            .digest("hex");

        // Si el contenido no cambió, reutilizamos
        // el embedding almacenado anteriormente.

        if (existingHashes.get(intent.id) === contentHash) {
            skipped++;
            continue;
        }

        // Reutilizamos encodeProduct porque representa
        // un documento semántico, no una consulta de búsqueda.
        // El servicio añade el prefijo passage de E5.

        const embedding =
            await embeddingService.encodeProduct(text);

        const vector = JSON.stringify(embedding);

        // Almacenamos el vector mediante SQL parametrizado.
        // Si ya existe para la intención y el mismo modelo,
        // actualizamos su contenido.

        await prisma.$executeRaw`
            INSERT INTO shopping_intent_embeddings (
                intent_id,
                model_id,
                content_hash,
                embedding,
                updated_at
            )
            VALUES (
                ${intent.id}::uuid,
                ${EMBEDDING_MODEL_ID},
                ${contentHash},
                ${vector}::vector,
                NOW()
            )
            ON CONFLICT (intent_id, model_id)
            DO UPDATE SET
                content_hash = EXCLUDED.content_hash,
                embedding = EXCLUDED.embedding,
                updated_at = NOW()
        `;

        generated++;

        console.log(
            `Processed: ${generated + skipped}/${intents.length}`,
        );
    }

    console.table({
        intents: intents.length,
        generated,
        skipped,
    });

    console.log(
        "Shopping intent embeddings generated successfully",
    );
}

main()
    .catch((error: unknown) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });