import { useId } from "react";

import type { InputHTMLAttributes } from "react";

import styles from "./Input.module.css";

interface InputProps
    extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    hideLabel?: boolean;
    error?: string;
}

// El input siempre dispone de una etiqueta accesible.
// Los errores pueden proceder de una validación Zod
// o de una respuesta de la API.

export function Input({
    id,
    label,
    hideLabel = false,
    error,
    className,
    "aria-describedby": describedBy,
    ...props
}: InputProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;

    const description = [
        describedBy,
        error ? errorId : undefined,
    ].filter(Boolean).join(" ");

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
                className={[
                    styles.input,
                    error && styles.invalid,
                    className,
                ].filter(Boolean).join(" ")}
                aria-invalid={error ? true : props["aria-invalid"]}
                aria-describedby={description || undefined}
            />

            {error && (
                <span
                    id={errorId}
                    className={styles.error}
                    role="alert"
                >
                    {error}
                </span>
            )}
        </div>
    );
}