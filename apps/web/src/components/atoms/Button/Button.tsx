import type { ButtonHTMLAttributes } from "react";

import styles from "./Button.module.css";

type ButtonVariant = "primary" | "secondary" | "text";

interface ButtonProps
    extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    fullWidth?: boolean;
}

// Botón presentacional reutilizable.
// No contiene lógica comercial ni ejecuta peticiones HTTP.

export function Button({
    variant = "primary",
    fullWidth = false,
    type = "button",
    className,
    children,
    ...props
}: ButtonProps) {
    const classes = [
        styles.button,
        styles[variant],
        fullWidth && styles.fullWidth,
        className,
    ].filter(Boolean).join(" ");

    return (
        <button
            {...props}
            type={type}
            className={classes}
        >
            {children}
        </button>
    );
}