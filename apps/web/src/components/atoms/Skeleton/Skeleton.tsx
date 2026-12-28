import type { CSSProperties } from "react";

import styles from "./Skeleton.module.css";

interface SkeletonProps {
    width?: CSSProperties["width"];
    height?: CSSProperties["height"];
    variant?: "rectangle" | "circle";
    className?: string;
}

// Marcador visual temporal sin contenido accesible.
// El organismo consumidor comunica el estado de carga.

export function Skeleton({
    width = "100%",
    height = 16,
    variant = "rectangle",
    className,
}: SkeletonProps) {
    return (
        <div
            aria-hidden="true"
            className={[
                styles.skeleton,
                styles[variant],
                className,
            ].filter(Boolean).join(" ")}
            style={{
                width,
                height,
            }}
        />
    );
}