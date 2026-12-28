-- CreateTable
CREATE TABLE "order_form_items" (
    "id" UUID NOT NULL,
    "order_form_id" UUID NOT NULL,
    "sku_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "order_form_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_forms" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_forms_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_form_items_sku_id_idx" ON "order_form_items"("sku_id");

-- CreateIndex
CREATE UNIQUE INDEX "order_form_items_order_form_id_sku_id_key" ON "order_form_items"("order_form_id", "sku_id");

-- AddForeignKey
ALTER TABLE "order_form_items" ADD CONSTRAINT "order_form_items_order_form_id_fkey" FOREIGN KEY ("order_form_id") REFERENCES "order_forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_form_items" ADD CONSTRAINT "order_form_items_sku_id_fkey" FOREIGN KEY ("sku_id") REFERENCES "skus"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
