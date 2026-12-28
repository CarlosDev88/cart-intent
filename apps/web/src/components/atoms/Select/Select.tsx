import { useId } from "react";

import type { SelectHTMLAttributes } from "react";

import styles from "./Select.module.css";

interface SelectProps
    extends SelectHTMLAttributes<HTMLSelectElement> {
    label: string;
    hideLabel?: boolean;
}

// Conservamos el select nativo para aprovechar
// su comportamiento accesible y navegación por teclado.

export function Select({
    id,
    label,
    hideLabel = false,
    className,
    children,
    ...props
}: SelectProps) {
    const generatedId = useId();
    const selectId = id ?? generatedId;

    return (
        <div className={styles.field}>
            <label
                htmlFor={selectId}
                className={
                    hideLabel
                        ? "visually-hidden"
                        : styles.label
                }
            >
                {label}
            </label>

            <select
                {...props}
                id={selectId}
                className={[
                    styles.select,
                    className,
                ].filter(Boolean).join(" ")}
            >
                {children}
            </select>
        </div>
    );
}