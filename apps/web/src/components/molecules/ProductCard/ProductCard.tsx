import { Link, useLocation } from "react-router-dom";

import type { ProductSummary } from "@cart-intent/shared";
import type { CatalogView } from "../../../hooks/useCatalogToolbar";

import { ProductImage } from "../../atoms/ProductImage";
import { Price } from "../../atoms/Price";
import { Badge } from "../../atoms/Badge";
import { Button } from "../../atoms/Button";
import { Icon } from "../../atoms/Icon";

import styles from "./ProductCard.module.css";

interface ProductCardProps {
    product: ProductSummary;
    view?: CatalogView;
}

// Presenta la información comercial del producto.
//
// Reutiliza el mismo contenido para las vistas de cuadrícula
// y listado, modificando únicamente su distribución visual.
//
// Mantiene independientes la navegación al detalle y la
// acción de agregar el producto al carrito.

export function ProductCard({
    product,
    view = "grid",
}: ProductCardProps) {
    const location = useLocation();

    const catalogReturnTo =
        location.pathname === "/" ||
            location.pathname === "/s"
            ? `${location.pathname}${location.search}`
            : undefined;
    return (
        <article
            className={[
                styles.card,
                view === "list" ? styles.list : "",
            ].filter(Boolean).join(" ")}
        >
            <Link
                to={`/producto/${product.id}`}
                state={
                    catalogReturnTo
                        ? { catalogReturnTo }
                        : undefined
                }
                className={styles.link}
            >
                <ProductImage
                    src={product.thumbnail?.url}
                    alt=""
                    className={styles.image}
                />

                <div className={styles.content}>
                    <p className={styles.metadata}>
                        {[
                            product.brand?.name,
                            product.category.name,
                        ].filter(Boolean).join(" · ")}
                    </p>

                    <h2 className={styles.name}>
                        {product.name}
                    </h2>

                    <div className={styles.prices}>
                        <Price
                            value={product.price}
                            variant="large"
                            className={styles.currentPrice}
                        />

                        {product.price !== null &&
                            product.listPrice !== null &&
                            product.listPrice > product.price && (
                                <Price
                                    value={product.listPrice}
                                    variant="previous"
                                />
                            )}
                    </div>

                    {!product.available && (
                        <Badge variant="warning">
                            Agotado
                        </Badge>
                    )}
                </div>
            </Link>

            <div className={styles.actions}>
                {/* Se habilitará al integrar el carrito. */}
                <Button fullWidth disabled>
                    <Icon name="plus" size={16} />

                    {product.available
                        ? "Agregar al carrito"
                        : "Producto agotado"}
                </Button>
            </div>
        </article>
    );
}