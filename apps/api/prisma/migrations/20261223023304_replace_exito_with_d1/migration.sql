/*
  Warnings:

  - The values [EXITO] on the enum `CatalogSource` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "CatalogSource_new" AS ENUM ('D1', 'JUMBO');
ALTER TABLE "products" ALTER COLUMN "source" TYPE "CatalogSource_new" USING ("source"::text::"CatalogSource_new");
ALTER TYPE "CatalogSource" RENAME TO "CatalogSource_old";
ALTER TYPE "CatalogSource_new" RENAME TO "CatalogSource";
DROP TYPE "public"."CatalogSource_old";
COMMIT;
