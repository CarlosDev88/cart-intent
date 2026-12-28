import type { HTMLAttributes } from "react";

import styles from "./Badge.module.css";

type BadgeVariant =
    | "neutral"
    | "success"
    | "warning"
    | "error";

interface BadgeProps
    extends HTMLAttributes<HTMLSpanElement> {
    variant?: BadgeVariant;
}

// Distintivo presentacional para comunicar estados.
// El texto permite identificarlos sin depender del color.

export function Badge({
    variant = "neutral",
    className,
    children,
    ...props
}: BadgeProps) {
    return (
        <span
            {...props}
            className={[
                styles.badge,
                styles[variant],
                className,
            ].filter(Boolean).join(" ")}
        >
            {children}
        </span>
    );
}