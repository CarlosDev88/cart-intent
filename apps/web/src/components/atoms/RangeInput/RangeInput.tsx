import { useId } from "react";

import type { InputHTMLAttributes } from "react";

import styles from "./RangeInput.module.css";

interface RangeInputProps extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type"
> {
    label: string;
    hideLabel?: boolean;
}

// El componente no calcula rangos comerciales.
// Recibe sus límites, valor y eventos mediante props.

export function RangeInput({
    id,
    label,
    hideLabel = false,
    className,
    ...props
}: RangeInputProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
        <div className={styles.field}>
            <label
                htmlFor={inputId}
                className={
                    hideLabel
                        ? "visually-hidden"
                        : styles.label
                }
            >
                {label}
            </label>

            <input
                {...props}
                id={inputId}
                type="range"
                className={[
                    styles.range,
                    className,
                ].filter(Boolean).join(" ")}
            />
        </div>
    );
}