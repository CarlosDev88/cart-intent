-- CreateEnum
CREATE TYPE "IntentProductRole" AS ENUM ('ANCHOR', 'COMPLEMENT');

-- CreateTable
CREATE TABLE "intent_products" (
    "intent_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "role" "IntentProductRole" NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL DEFAULT 1,

    CONSTRAINT "intent_products_pkey" PRIMARY KEY ("intent_id","product_id","role")
);

-- CreateTable
CREATE TABLE "shopping_intent_embeddings" (
    "intent_id" UUID NOT NULL,
    "model_id" TEXT NOT NULL,
    "content_hash" VARCHAR(64) NOT NULL,
    "embedding" vector(384) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shopping_intent_embeddings_pkey" PRIMARY KEY ("intent_id","model_id")
);

-- CreateTable
CREATE TABLE "shopping_intents" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shopping_intents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "intent_products_product_id_role_idx" ON "intent_products"("product_id", "role");

-- CreateIndex
CREATE UNIQUE INDEX "shopping_intents_key_key" ON "shopping_intents"("key");

-- AddForeignKey
ALTER TABLE "intent_products" ADD CONSTRAINT "intent_products_intent_id_fkey" FOREIGN KEY ("intent_id") REFERENCES "shopping_intents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intent_products" ADD CONSTRAINT "intent_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopping_intent_embeddings" ADD CONSTRAINT "shopping_intent_embeddings_intent_id_fkey" FOREIGN KEY ("intent_id") REFERENCES "shopping_intents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
