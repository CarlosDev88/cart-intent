import { prisma } from
    "../../src/infrastructure/database/prisma.js";

const definitions = [
    {
        key: "dept",
        label: "Departamento",
        type: "CATEGORY",
        scope: "PRODUCT",
        sortOrder: 10,
    },
    {
        key: "category",
        label: "Categoría",
        type: "CATEGORY",
        scope: "PRODUCT",
        sortOrder: 20,
    },
    {
        key: "brand",
        label: "Marca",
        type: "CHECKBOX",
        scope: "PRODUCT",
        sortOrder: 30,
    },
    {
        key: "price",
        label: "Precio",
        type: "RANGE",
        scope: "SKU",
        sortOrder: 40,
    },
    {
        key: "color",
        label: "Color",
        type: "CHECKBOX",
        scope: "SKU",
        sortOrder: 50,
    },
    {
        key: "sizeAttr",
        label: "Talla",
        type: "CHECKBOX",
        scope: "SKU",
        sortOrder: 60,
    },
] as const;

// Inicializamos los filtros disponibles sin crear registros
// duplicados cada vez que se ejecuta el proceso.

async function main() {
    for (const definition of definitions) {
        await prisma.facetDefinition.upsert({
            where: {
                key: definition.key,
            },
            update: {
                label: definition.label,
                type: definition.type,
                scope: definition.scope,
                sortOrder: definition.sortOrder,
            },
            create: {
                ...definition,
                isFilterable: true,
            },
        });
    }

    console.log(
        `${definitions.length} filter definitions initialized`,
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