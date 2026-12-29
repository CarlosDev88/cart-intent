import type {
    OrderFormItem,
    OrderFormMessage,
} from "@cart-intent/shared";

import { ProductImage } from "../../atoms/ProductImage";
import { Price } from "../../atoms/Price";
import { Badge } from "../../atoms/Badge";
import { IconButton } from "../../atoms/IconButton";

import { CartQuantitySelector } from "../CartQuantitySelector";

import styles from "./CartItem.module.css";

import { CartLink } from "../../atoms/CartLink";
import { useCart } from "../../../hooks/useCart";

interface CartItemProps {
    item: OrderFormItem;
    messages: readonly OrderFormMessage[];
    disabled?: boolean;

    onQuantityChange: (
        quantity: number,
    ) => void;
}

// Representa una línea del OrderForm.
// Comparte las reglas de cantidad con PLP y PDP.

export function CartItem({
    item,
    messages,
    disabled = false,
    onQuantityChange,
}: CartItemProps) {
    const unavailable =
        messages.some(
            (message) =>
                message.skuId === item.skuId &&
                message.code === "SKU_UNAVAILABLE",
        ) ||
        (
            !item.available &&
            item.stock >= item.quantity
        );

    const outOfStock =
        !unavailable &&
        item.stock === 0;

    const insufficientStock =
        !unavailable &&
        item.stock > 0 &&
        item.quantity > item.stock;

    const { closeCart } = useCart();

    const productPath = `/producto/${item.productId}`;

    return (
        <article className={styles.item}>
            <CartLink
                to={productPath}
                onClick={closeCart}
                className={styles.imageLink}
                aria-label={`Ver detalle de ${item.name}`}
            >
                <ProductImage
                    src={item.thumbnail?.url}
                    alt=""
                    className={styles.image}
                />
            </CartLink>

            <div className={styles.content}>
                <div className={styles.heading}>
                    <h3 className={styles.name}>
                        <CartLink
                            to={productPath}
                            onClick={closeCart}
                            className={styles.productLink}
                        >
                            {item.name}
                        </CartLink>
                    </h3>

                    <IconButton
                        icon="trash"
                        label={`Eliminar ${item.name}, ${item.skuName}`}
                        variant="text"
                        disabled={disabled}
                        onClick={() =>
                            onQuantityChange(0)
                        }
                    />
                </div>

                {item.skuName !== item.name && (
                    <p className={styles.variant}>
                        {item.skuName}
                    </p>
                )}

                <div className={styles.prices}>
                    <Price value={item.price} />

                    {item.listPrice !== null &&
                        item.listPrice > item.price && (
                            <Price
                                value={item.listPrice}
                                variant="previous"
                            />
                        )}
                </div>

                {unavailable && (
                    <Badge variant="warning">
                        Producto no disponible
                    </Badge>
                )}

                {outOfStock && (
                    <Badge variant="warning">
                        Agotado
                    </Badge>
                )}

                {insufficientStock && (
                    <p
                        className={styles.warning}
                        role="status"
                    >
                        Solo hay {item.stock} unidades
                        disponibles.
                    </p>
                )}

                <div className={styles.actions}>
                    <CartQuantitySelector
                        item={item}
                        messages={messages}
                        label={`Cantidad de ${item.name}, ${item.skuName}`}
                        disabled={disabled}
                        showRemoveAction={false}
                        onQuantityChange={onQuantityChange}
                    />

                    <div className={styles.subtotal}>
                        <span>Subtotal</span>

                        <Price
                            value={item.lineTotal}
                            variant="large"
                        />
                    </div>
                </div>
            </div>
        </article>
    );
}