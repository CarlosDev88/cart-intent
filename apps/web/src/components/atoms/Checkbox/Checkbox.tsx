import { useId } from "react";

import type { InputHTMLAttributes } from "react";

import styles from "./Checkbox.module.css";

interface CheckboxProps
    extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
    label: string;
}

// Checkbox nativo reutilizable.
// Su estado seleccionado lo controla el componente consumidor.

export function Checkbox({
    id,
    label,
    className,
    ...props
}: CheckboxProps) {
    const generatedId = useId();
    const checkboxId = id ?? generatedId;

    return (
        <label
            htmlFor={checkboxId}
            className={styles.checkbox}
        >
            <input
                {...props}
                id={checkboxId}
                type="checkbox"
                className={[
                    styles.input,
                    className,
                ].filter(Boolean).join(" ")}
            />

            <span>{label}</span>
        </label>
    );
}