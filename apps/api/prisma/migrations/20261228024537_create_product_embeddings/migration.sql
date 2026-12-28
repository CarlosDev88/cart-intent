-- CreateTable
CREATE TABLE "product_embeddings" (
    "product_id" UUID NOT NULL,
    "model_id" TEXT NOT NULL,
    "content_hash" VARCHAR(64) NOT NULL,
    "embedding" vector(384) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_embeddings_pkey" PRIMARY KEY ("product_id","model_id")
);

-- AddForeignKey
ALTER TABLE "product_embeddings" ADD CONSTRAINT "product_embeddings_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
