// este scrip coordina el proceso de vectorizacion
// consulta los prodcutos de la base de datos
// construye el texto con los demas atributos del prodcuto no solo el nombre
// comprueba si ya fue vectorizado
//  genera el vector
// iserta si no existe actualiza si exsite el vector y tiene algo diferente

import { createHash } from "node:crypto";

import { prisma } from "../../src/infrastructure/database/prisma.js";

import { embeddingService } from "../../src/infrastructure/embeddings/embedding.service.js";

import { EMBEDDING_MODEL_ID } from "../../src/infrastructure/embeddings/embedding.config.js";

import { embeddingRepository } from "../../src/modules/search/repositories/embedding.repository.js";

import { buildProductSearchText } from "../../src/modules/search/services/product-search-text.js";

async function main(): Promise<void> {
    const products = await embeddingRepository.findProducts();

    const existingHashes = await embeddingRepository.findHashes(
        EMBEDDING_MODEL_ID,
    );

    let generated = 0;
    let skipped = 0;

    console.log(`Products to process: ${products.length}`);

    for (const product of products) {
        const text = buildProductSearchText(product);

        const contentHash = createHash("sha256")
            .update(text)
            .digest("hex");

        // Si el contenido no ha cambiado, reutilizamos el vector.
        if (existingHashes.get(product.id) === contentHash) {
            skipped++;
        } else {
            // lo guarda si es nuevo y lo actualiza si hay algo nuevo
            const vector = await embeddingService.encodeProduct(text);

            await embeddingRepository.save({
                productId: product.id,
                modelId: EMBEDDING_MODEL_ID,
                contentHash,
                vector,
            });

            generated++;
        }

        const processed = generated + skipped;

        if (
            processed % 25 === 0 ||
            processed === products.length
        ) {
            console.log(`Processed: ${processed}/${products.length}`);
        }
    }

    console.table({
        products: products.length,
        generated,
        skipped,
    });

    console.log("Product embeddings generated successfully");
}

main()
    .catch((error: unknown) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });