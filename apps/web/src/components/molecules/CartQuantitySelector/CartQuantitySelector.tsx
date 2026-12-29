import type {
    OrderFormItem,
    OrderFormMessage,
} from "@cart-intent/shared";

import { Button } from "../../atoms/Button";
import { QuantitySelector } from "../QuantitySelector";

interface CartQuantitySelectorProps {
    item: OrderFormItem;
    messages: readonly OrderFormMessage[];

    label?: string;
    disabled?: boolean;
    showRemoveAction?: boolean;

    onQuantityChange: (quantity: number) => void;
}

// Control de cantidad compartido por PLP, PDP y minicart.
//
// Nunca mantiene una cantidad local independiente.
// La cantidad visible siempre procede del OrderForm.

export function CartQuantitySelector({
    item,
    messages,
    label = "Cantidad",
    disabled = false,
    showRemoveAction = true,
    onQuantityChange,
}: CartQuantitySelectorProps) {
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

    const canIncrement =
        !unavailable &&
        item.available &&
        item.quantity < Math.min(
            item.stock,
            2147483647,
        );

    const canDecrement =
        item.quantity === 1 ||
        (
            !unavailable &&
            item.stock > 0
        );

    return (
        <div>
            <QuantitySelector
                label={label}
                value={item.quantity}
                disabled={disabled}
                canIncrement={canIncrement}
                canDecrement={canDecrement}
                onIncrement={() =>
                    onQuantityChange(
                        item.quantity + 1,
                    )
                }
                onDecrement={() =>
                    onQuantityChange(
                        Math.min(
                            item.quantity - 1,
                            item.stock,
                        ),
                    )
                }
            />

            {!canDecrement && showRemoveAction && (
                <Button
                    variant="text"
                    fullWidth
                    disabled={disabled}
                    onClick={() =>
                        onQuantityChange(0)
                    }
                >
                    Eliminar del carrito
                </Button>
            )}
        </div>
    );
}