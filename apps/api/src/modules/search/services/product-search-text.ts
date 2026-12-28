import { catalogAttributesSchema } from "@cart-intent/shared";
import { getColorName } from "./color-name.js";

// Para mejorar la búsqueda semántica necesitamos más información
// del producto, no solamente su nombre.
// Por eso tomamos datos de diferentes campos del producto para
// construir una descripción mas detallada, que posteriormente
// será vectorizada por el modelo de embeddings.

interface SearchableProduct {
    name: string;
    description: string | null;
    brand: { name: string } | null;
    category: { name: string };
    specifications: unknown;
    skus: { attributes: unknown }[];
}

function formatAttributes(value: unknown): string {
    const attributes = catalogAttributesSchema.parse(value);

    return Object.entries(attributes)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, values]) => {
            const label = key === "size" ? "talla" : key;

            const normalizedValues = values.map((item) =>
                key === "color" ? getColorName(item) : item,
            );

            return `${label}: ${[...new Set(normalizedValues)].sort().join(", ")}`;
        })
        .join("; ");
}

// Construye el texto descriptivo que será vectorizado.
export function buildProductSearchText(
    product: SearchableProduct,
): string {
    const variants = [
        ...new Set(
            product.skus
                .map((sku) => formatAttributes(sku.attributes))
                .filter(Boolean),
        ),
    ].sort();

    return [
        `Producto: ${product.name}`,
        product.brand ? `Marca: ${product.brand.name}` : "",
        `Categoría: ${product.category.name}`,
        `Especificaciones: ${formatAttributes(product.specifications)}`,
        variants.length ? `Variantes: ${variants.join(" | ")}` : "",
        product.description
            ? `Descripción: ${product.description}`
            : "",
    ]
        .filter(Boolean)
        .join("\n");
}