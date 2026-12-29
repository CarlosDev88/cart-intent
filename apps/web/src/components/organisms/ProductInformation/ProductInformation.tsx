import { useState } from "react";

import type {
    ProductDetail,
    Sku,
} from "@cart-intent/shared";

import type {
    SkuSelection,
} from "../../../hooks/useSkuSelection";

import { useCart } from "../../../hooks/useCart";

import { Price } from "../../atoms/Price";
import { Button } from "../../atoms/Button";
import { Icon } from "../../atoms/Icon";

import { SkuSelector } from "../../molecules/SkuSelector";
import { QuantitySelector } from "../../molecules/QuantitySelector";
import { CartQuantitySelector } from "../../molecules/CartQuantitySelector";

import styles from "./ProductInformation.module.css";

interface ProductInformationProps {
    product: ProductDetail;
    selection: SkuSelection;
}

interface PurchaseControlsProps {
    product: ProductDetail;
    sku?: Sku;
    available: boolean;
}

// Control previo a la compra.
//
// La cantidad es temporal hasta que el usuario
// confirma la adición al carrito.

function InitialPurchaseControls({
    product,
    sku,
    available,
}: PurchaseControlsProps) {
    const [quantity, setQuantity] = useState("1");

    const {
        isLoading,
        isMutating,
        hasLoadError,
        orderForm,
        addItem,
    } = useCart();

    const maximum = Math.min(
        sku?.stock ?? 0,
        2147483647,
    );

    const disabled =
        maximum === 0 ||
        isLoading ||
        isMutating ||
        (hasLoadError && !orderForm);

    const numericQuantity = Number(quantity);

    const valid =
        quantity.trim() !== "" &&
        Number.isInteger(numericQuantity) &&
        numericQuantity >= 1 &&
        numericQuantity <= maximum;

    function handleAdd(): void {
        if (!sku || !valid || disabled) return;

        // En la PDP conocemos toda la información
        // comercial del SKU para actualizar optimistamente.

        void addItem(
            sku.id,
            numericQuantity,
            {
                skuId: sku.id,
                productId: product.id,

                name: product.name,
                skuName: sku.name,
                slug: product.slug,

                thumbnail: sku.images[0] ?? null,
                attributes: sku.attributes,

                price: sku.price,
                listPrice: sku.listPrice,

                stock: sku.stock,
                available: sku.stock > 0,
            },
        );
    }

    return (
        <div className={styles.purchase}>
            <QuantitySelector
                value={quantity}
                disabled={disabled}
                error={
                    !disabled && !valid
                        ? `Ingresa una cantidad entre 1 y ${maximum}`
                        : undefined
                }
                canDecrement={
                    valid && numericQuantity > 1
                }
                canIncrement={
                    valid && numericQuantity < maximum
                }
                onValueChange={setQuantity}
                onIncrement={() =>
                    setQuantity(
                        String(Math.min(
                            numericQuantity + 1,
                            maximum,
                        )),
                    )
                }
                onDecrement={() =>
                    setQuantity(
                        String(Math.max(
                            numericQuantity - 1,
                            1,
                        )),
                    )
                }
            />

            <Button
                fullWidth
                disabled={
                    disabled ||
                    !valid ||
                    !sku
                }
                onClick={handleAdd}
            >
                <Icon name="plus" size={18} />

                {available
                    ? "Agregar al carrito"
                    : "Producto agotado"}
            </Button>
        </div>
    );
}

// Cuando el SKU ya existe en el OrderForm,
// utilizamos exclusivamente su cantidad real.

function PurchaseControls({
    product,
    sku,
    available,
}: PurchaseControlsProps) {
    const {
        orderForm,
        isLoading,
        isMutating,
        hasLoadError,
        setQuantity,
    } = useCart();

    const cartItem = orderForm?.items.find(
        (item) => item.skuId === sku?.id,
    );

    if (cartItem) {
        return (
            <div className={styles.purchase}>
                <CartQuantitySelector
                    item={cartItem}
                    messages={orderForm?.messages ?? []}
                    disabled={
                        isLoading ||
                        isMutating ||
                        (hasLoadError && !orderForm)
                    }
                    onQuantityChange={(quantity) => {
                        void setQuantity(
                            cartItem.skuId,
                            quantity,
                        );
                    }}
                />
            </div>
        );
    }

    return (
        <InitialPurchaseControls
            product={product}
            sku={sku}
            available={available}
        />
    );
}

// Presenta los datos comerciales del producto
// y las acciones correspondientes al SKU seleccionado.

export function ProductInformation({
    product,
    selection,
}: ProductInformationProps) {
    const sku = selection.previewSku;

    const price = sku?.price ?? product.price;

    const listPrice = sku
        ? sku.listPrice
        : product.listPrice;

    const reference =
        sku?.reference ?? product.reference;

    const available = selection.selectedSku
        ? selection.selectedSku.stock > 0
        : product.available;

    return (
        <section
            className={styles.information}
            aria-label="Información del producto"
        >
            {product.brand && (
                <p className={styles.brand}>
                    {product.brand.name}
                </p>
            )}

            <h1>{product.name}</h1>

            {reference && (
                <p className={styles.reference}>
                    Referencia: {reference}
                </p>
            )}

            <div className={styles.commercial}>
                <p className={styles.unit}>
                    Precio por unidad
                </p>

                <div className={styles.prices}>
                    <Price
                        value={price}
                        variant="large"
                        className={styles.currentPrice}
                    />

                    {price !== null &&
                        listPrice !== null &&
                        listPrice > price && (
                            <Price
                                value={listPrice}
                                variant="previous"
                            />
                        )}
                </div>

                <p
                    className={
                        available
                            ? styles.available
                            : styles.unavailable
                    }
                >
                    {available
                        ? "● Disponible"
                        : "● Agotado"}
                </p>
            </div>

            <SkuSelector selection={selection} />

            <PurchaseControls
                key={
                    selection.selectedSku?.id ??
                    "unselected"
                }
                product={product}
                sku={selection.selectedSku}
                available={available}
            />
        </section>
    );
}