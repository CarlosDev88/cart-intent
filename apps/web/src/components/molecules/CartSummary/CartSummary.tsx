import { Price } from "../../atoms/Price";
import { Button } from "../../atoms/Button";

import styles from "./CartSummary.module.css";

interface CartSummaryProps {
    value: number;
    totalQuantity: number;
    hasUnavailableItems: boolean;
    onContinueShopping: () => void;
}

// Presenta el resumen comercial del carrito.
//
// Los totales proceden exclusivamente del OrderForm.

export function CartSummary({
    value,
    totalQuantity,
    hasUnavailableItems,
    onContinueShopping,
}: CartSummaryProps) {
    return (
        <div className={styles.summary}>
            <div className={styles.units}>
                <span>Total de unidades</span>
                <strong>{totalQuantity}</strong>
            </div>

            <div
                className={styles.total}
                aria-live="polite"
            >
                <strong>
                    {hasUnavailableItems
                        ? "Subtotal estimado"
                        : "Subtotal"}
                </strong>

                <Price
                    value={value}
                    variant="large"
                />
            </div>

            <Button
                variant="secondary"
                fullWidth
                onClick={onContinueShopping}
            >
                Seguir comprando
            </Button>
        </div>
    );
}