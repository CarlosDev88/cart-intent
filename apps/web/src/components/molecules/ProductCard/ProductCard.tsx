import {
    useLocation,
    useNavigate,
} from "react-router-dom";

import type { ProductSummary } from "@cart-intent/shared";
import type { CatalogView } from "../../../hooks/useCatalogToolbar";

import { useCart } from "../../../hooks/useCart";

import {
    withOrderFormId,
} from "../../../utils/cartParams";

import { CartLink } from "../../atoms/CartLink";
import { ProductImage } from "../../atoms/ProductImage";
import { Price } from "../../atoms/Price";
import { Badge } from "../../atoms/Badge";
import { Button } from "../../atoms/Button";
import { Icon } from "../../atoms/Icon";

import {
    CartQuantitySelector,
} from "../CartQuantitySelector";

import styles from "./ProductCard.module.css";

interface ProductCardProps {
    product: ProductSummary;
    view?: CatalogView;
    compact?: boolean;
    returnTo?: string;
    onDismiss?: () => void;
}

// Presenta el producto y conecta sus acciones comerciales
// con el OrderForm compartido de la aplicación.

export function ProductCard({
    product,
    view = "grid",
    compact = false,
    returnTo,
    onDismiss,
}: ProductCardProps) {
    const location = useLocation();
    const navigate = useNavigate();

    const {
        orderFormId,
        orderForm,
        isLoading,
        isMutating,
        hasLoadError,
        addItem,
        setQuantity,
    } = useCart();

    const catalogReturnTo =
        returnTo ??
        (
            location.pathname === "/" ||
                location.pathname === "/s"
                ? `${location.pathname}${location.search}`
                : undefined
        );

    const returnState = catalogReturnTo
        ? { catalogReturnTo }
        : undefined;

    const detailPath =
        `/producto/${product.id}`;

    const skuId =
        product.defaultSkuId ??
        (
            product.skuCount === 1
                ? orderForm?.items.find(
                    (item) =>
                        item.productId === product.id,
                )?.skuId
                : undefined
        );

    const cartItem = orderForm?.items.find(
        (item) => item.skuId === skuId,
    );

    const disabled =
        isLoading ||
        isMutating ||
        (hasLoadError && !orderForm);

    return (
        <article
            className={[
                styles.card,
                view === "list" ? styles.list : "",
                compact ? styles.compact : "",
            ].filter(Boolean).join(" ")}
        >
            <CartLink
                to={detailPath}
                state={returnState}
                onClick={onDismiss}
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
            </CartLink>

            <div className={styles.actions}>
                {cartItem ? (
                    <CartQuantitySelector
                        item={cartItem}
                        messages={orderForm?.messages ?? []}
                        label={`Cantidad de ${product.name}`}
                        disabled={disabled}
                        onQuantityChange={(quantity) => {
                            void setQuantity(
                                cartItem.skuId,
                                quantity,
                            );
                        }}
                    />
                ) : (
                    <Button
                        fullWidth
                        disabled={
                            !product.available ||
                            disabled
                        }
                        onClick={() => {
                            if (skuId) {
                                void addItem(skuId, 1).then((success) => {
                                    if (success) {
                                        onDismiss?.();
                                    }
                                });
                            } else {
                                onDismiss?.();

                                void navigate(
                                    withOrderFormId(
                                        detailPath,
                                        orderFormId,
                                    ),
                                    { state: returnState },
                                );
                            }
                        }}
                    >
                        <Icon name="plus" size={16} />

                        {!product.available
                            ? "Producto agotado"
                            : skuId
                                ? "Agregar al carrito"
                                : "Elegir opciones"}
                    </Button>
                )}
            </div>
        </article>
    );
}