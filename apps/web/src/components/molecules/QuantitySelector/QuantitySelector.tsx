import { Input } from "../../atoms/Input";
import { IconButton } from "../../atoms/IconButton";

import styles from "./QuantitySelector.module.css";

interface QuantitySelectorProps {
    value: string | number;

    label?: string;
    error?: string;
    disabled?: boolean;

    canIncrement?: boolean;
    canDecrement?: boolean;

    onValueChange?: (value: string) => void;

    onIncrement: () => void;
    onDecrement: () => void;
}

// Los hooks consumidores controlan cantidades, stock
// y validación compartida. Esta molécula solo presenta
// los controles y transmite las interacciones.

export function QuantitySelector({
    value,
    label = "Cantidad",
    error,
    disabled = false,
    canIncrement = true,
    canDecrement = true,
    onValueChange,
    onIncrement,
    onDecrement,
}: QuantitySelectorProps) {
    return (
        <div className={styles.selector}>
            <IconButton
                icon="minus"
                label={`Disminuir ${label.toLowerCase()}`}
                disabled={disabled || !canDecrement}
                onClick={onDecrement}
            />

            <div className={styles.inputWrapper}>
                <Input
                    label={label}
                    hideLabel
                    type="number"
                    step={1}
                    value={value}
                    error={error}
                    disabled={disabled}
                    readOnly={!onValueChange}
                    onChange={(event) =>
                        onValueChange?.(event.target.value)
                    }
                    className={styles.input}
                />
            </div>

            <IconButton
                icon="plus"
                label={`Aumentar ${label.toLowerCase()}`}
                disabled={disabled || !canIncrement}
                onClick={onIncrement}
            />
        </div>
    );
}