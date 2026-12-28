import type { ProductSummary } from "@cart-intent/shared";

import { ProductCard } from "../../molecules/ProductCard";

import styles from "./ProductGrid.module.css";

interface ProductGridProps {
    products: readonly ProductSummary[];
}

// Organiza los productos recibidos en una cuadrícula.
// No realiza consultas ni modifica los datos del catálogo.

export function ProductGrid({
    products,
}: ProductGridProps) {
    return (
        <ul
            className={styles.grid}
            aria-label="Listado de productos"
            role="list"
        >
            {products.map((product) => (
                <li key={product.id}>
                    <ProductCard product={product} />
                </li>
            ))}
        </ul>
    );
}