import {
    useLocation,
    useNavigate,
} from "react-router-dom";

import type {
    Recommendation,
} from "@cart-intent/shared";

import { useCart } from "../../../hooks/useCart";

import {
    withOrderFormId,
} from "../../../utils/cartParams";

import { CartLink } from "../../atoms/CartLink";
import { ProductImage } from "../../atoms/ProductImage";
import { Price } from "../../atoms/Price";
import { Button } from "../../atoms/Button";
import { Icon } from "../../atoms/Icon";

import styles from "./RecommendationCard.module.css";

interface RecommendationCardProps {
    recommendation: Recommendation;
    placement: "pdp" | "minicart";
}

// Presenta un complemento comercial y la explicación
// generada por el motor de recomendaciones.
//
// Reutiliza las acciones del carrito compartido.
// Los productos con variantes requieren visitar la PDP.
//
// Adapta su presentación al espacio disponible:
// vertical en la PDP y compacta en minicart y móvil.

export function RecommendationCard({
    recommendation,
    placement,
}: RecommendationCardProps) {
    const { product, reasonLabel } = recommendation;

    const location = useLocation();
    const navigate = useNavigate();

    const {
        orderFormId,
        orderForm,

        isLoading,
        isMutating,
        hasLoadError,

        addItem,
        closeCart,
    } = useCart();

    const detailPath = `/producto/${product.id}`;

    const skuId = product.skuCount === 1
        ? product.defaultSkuId
        : null;

    const alreadyInCart =
        orderForm?.items.some(
            (item) => item.productId === product.id,
        ) ?? false;

    const disabled =
        !product.available ||
        alreadyInCart ||
        isLoading ||
        isMutating ||
        (hasLoadError && !orderForm);

    const previousState: unknown = location.state;

    const catalogReturnTo =
        location.pathname === "/" ||
            location.pathname === "/s"
            ? `${location.pathname}${location.search}`
            : typeof previousState === "object" &&
                previousState !== null &&
                "catalogReturnTo" in previousState &&
                typeof previousState.catalogReturnTo === "string"
                ? previousState.catalogReturnTo
                : undefined;

    const returnState = catalogReturnTo
        ? { catalogReturnTo }
        : undefined;

    function handleNavigation(): void {
        if (placement === "minicart") {
            closeCart();
        }
    }

    function handlePurchase(): void {
        if (disabled) return;

        if (skuId) {
            void addItem(skuId, 1);
            return;
        }

        handleNavigation();

        void navigate(
            withOrderFormId(
                detailPath,
                orderFormId,
            ),
            {
                state: returnState,
            },
        );
    }

    const actionLabel = !product.available
        ? "Agotado"
        : alreadyInCart
            ? "En el carrito"
            : skuId
                ? "Agregar"
                : "Elegir opciones";

    const accessibleLabel = !product.available ||
        alreadyInCart
        ? `${actionLabel}: ${product.name}`
        : skuId
            ? `Agregar ${product.name} al carrito`
            : `Elegir opciones de ${product.name}`;

    return (
        <article
            className={[
                styles.card,
                styles[placement],
            ].join(" ")}
        >
            <CartLink
                to={detailPath}
                state={returnState}
                onClick={handleNavigation}
                className={styles.link}
            >
                <ProductImage
                    src={product.thumbnail?.url}
                    alt=""
                    className={styles.image}
                />

                <h3 className={styles.name}>
                    {product.name}
                </h3>
            </CartLink>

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

            <p className={styles.reason}>
                {reasonLabel}
            </p>

            <div className={styles.actions}>
                <Button
                    fullWidth
                    disabled={disabled}
                    aria-label={accessibleLabel}
                    onClick={handlePurchase}
                >
                    {skuId &&
                        product.available &&
                        !alreadyInCart && (
                            <Icon
                                name="plus"
                                size={16}
                            />
                        )}

                    {actionLabel}
                </Button>
            </div>
        </article>
    );
}