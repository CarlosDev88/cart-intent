import type {
    ProductDetail,
} from "@cart-intent/shared";

import styles from "./ProductSpecifications.module.css";

interface ProductSpecificationsProps {
    product: ProductDetail;
}

const attributeLabels: Record<string, string> = {
    origin: "Origen",
    material: "Material",
    color: "Color",
    size: "Talla",
    model: "Modelo",
    weight: "Peso",
    dimensions: "Dimensiones",
};

function formatLabel(key: string): string {
    return attributeLabels[key] ??
        key.replace(/[-_]/g, " ");
}

// Presenta las especificaciones disponibles sin asumir
// que todos los departamentos comparten los mismos atributos.

export function ProductSpecifications({
    product,
}: ProductSpecificationsProps) {
    const specifications = Object.entries(
        product.specifications,
    ).filter(([, values]) => values.length > 0);

    return (
        <section
            className={styles.specifications}
            aria-label="Descripción y características"
        >
            <details open>
                <summary>Descripción del producto</summary>

                <p>
                    {product.description?.trim() ||
                        "No hay descripción disponible."}
                </p>
            </details>

            <details>
                <summary>Características</summary>

                <dl className={styles.attributes}>
                    <dt>Categoría</dt>
                    <dd>{product.category.name}</dd>

                    {product.brand && (
                        <>
                            <dt>Marca</dt>
                            <dd>{product.brand.name}</dd>
                        </>
                    )}

                    {specifications.map(([key, values]) => (
                        <div
                            key={key}
                            className={styles.attribute}
                        >
                            <dt>{formatLabel(key)}</dt>
                            <dd>{values.join(", ")}</dd>
                        </div>
                    ))}
                </dl>
            </details>
        </section>
    );
}