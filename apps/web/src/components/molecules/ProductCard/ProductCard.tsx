import { Link } from "react-router-dom";

import type { ProductSummary } from "@cart-intent/shared";

import { ProductImage } from "../../atoms/ProductImage";
import { Price } from "../../atoms/Price";
import { Badge } from "../../atoms/Badge";
import { Button } from "../../atoms/Button";
import { Icon } from "../../atoms/Icon";

import styles from "./ProductCard.module.css";

interface ProductCardProps {
    product: ProductSummary;
}

// Presenta la información comercial del producto.
// Permite navegar al detalle y reserva una acción
// independiente para agregar el producto al carrito.

export function ProductCard({ product }: ProductCardProps) {
    return (
        <article className={styles.card}>
            <Link
                to={`/producto/${product.id}`}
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