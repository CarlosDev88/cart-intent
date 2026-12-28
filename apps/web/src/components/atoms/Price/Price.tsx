import { formatCurrency } from "../../../utils/formatCurrency";

import styles from "./Price.module.css";

type PriceVariant = "default" | "large" | "previous";

interface PriceProps {
    value: number | null;
    variant?: PriceVariant;
    className?: string;
}

// Presenta los precios calculados por el backend.
// No calcula descuentos ni modifica precios comerciales.

export function Price({
    value,
    variant = "default",
    className,
}: PriceProps) {
    return (
        <span
            className={[
                styles.price,
                styles[variant],
                className,
            ].filter(Boolean).join(" ")}
        >
            {value === null
                ? "Precio no disponible"
                : formatCurrency(value)}
        </span>
    );
}