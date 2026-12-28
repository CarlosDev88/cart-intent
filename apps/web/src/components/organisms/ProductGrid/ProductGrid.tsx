import type { ProductSummary } from "@cart-intent/shared";
import type { CatalogView } from "../../../hooks/useCatalogToolbar";

import { ProductCard } from "../../molecules/ProductCard";

import styles from "./ProductGrid.module.css";

interface ProductGridProps {
    products: readonly ProductSummary[];
    view?: CatalogView;
}

// Organiza los productos en cuadrícula o listado.
//
// No realiza consultas ni modifica el orden de los datos
// recibidos desde el backend.

export function ProductGrid({
    products,
    view = "grid",
}: ProductGridProps) {
    return (
        <ul
            className={[
                styles.grid,
                view === "list" ? styles.list : "",
            ].filter(Boolean).join(" ")}
            aria-label="Listado de productos"
            role="list"
        >
            {products.map((product) => (
                <li key={product.id}>
                    <ProductCard
                        product={product}
                        view={view}
                    />
                </li>
            ))}
        </ul>
    );
}