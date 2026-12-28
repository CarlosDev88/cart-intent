import { useState } from "react";

import type {
    ProductDetail,
    Sku,
} from "@cart-intent/shared";

import type {
    SkuSelection,
} from "../../../hooks/useSkuSelection";

import { Price } from "../../atoms/Price";
import { Button } from "../../atoms/Button";
import { Icon } from "../../atoms/Icon";

import { SkuSelector } from "../../molecules/SkuSelector";
import { QuantitySelector } from "../../molecules/QuantitySelector";

import styles from "./ProductInformation.module.css";

interface ProductInformationProps {
    product: ProductDetail;
    selection: SkuSelection;
}

interface PurchaseControlsProps {
    sku?: Sku;
    available: boolean;
}

// La cantidad se limita al stock del SKU seleccionado.
// El carrito se conectará posteriormente.

function PurchaseControls({
    sku,
    available,
}: PurchaseControlsProps) {
    const [quantity, setQuantity] = useState("1");

    const maximum = Math.min(sku?.stock ?? 0, 99);
    const disabled = maximum === 0;

    const numericQuantity = Number(quantity);

    const valid =
        quantity.trim() !== "" &&
        Number.isInteger(numericQuantity) &&
        numericQuantity >= 1 &&
        numericQuantity <= maximum;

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
                canDecrement={valid && numericQuantity > 1}
                canIncrement={valid && numericQuantity < maximum}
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

            <Button fullWidth disabled>
                <Icon name="plus" size={18} />

                {available
                    ? "Agregar al carrito"
                    : "Producto agotado"}
            </Button>
        </div>
    );
}

// Presenta la información comercial del producto
// utilizando los datos del SKU seleccionado o de vista previa.

export function ProductInformation({
    product,
    selection,
}: ProductInformationProps) {
    const sku = selection.previewSku;

    const price = sku?.price ?? product.price;

    const listPrice = sku
        ? sku.listPrice
        : product.listPrice;

    const reference = sku?.reference ?? product.reference;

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
                key={selection.selectedSku?.id ?? "unselected"}
                sku={selection.selectedSku}
                available={available}
            />
        </section>
    );
}