import { useState } from "react";

import { Icon } from "../Icon";

import styles from "./ProductImage.module.css";

interface ProductImageProps {
    src?: string | null;
    alt: string;
    loading?: "lazy" | "eager";
    className?: string;
}

// Si la imagen no existe o no se puede descargar,
// mostramos un fallback sin interrumpir el listado.

export function ProductImage({
    src,
    alt,
    loading = "lazy",
    className,
}: ProductImageProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(
        null,
    );

    const unavailable = !src || failedSrc === src;

    return (
        <div
            className={[
                styles.container,
                className,
            ].filter(Boolean).join(" ")}
        >
            {unavailable ? (
                <div
                    className={styles.fallback}
                    role={alt ? "img" : undefined}
                    aria-label={alt || undefined}
                    aria-hidden={!alt}
                >
                    <Icon name="image" size={40} />

                    <span aria-hidden="true">
                        Sin imagen disponible
                    </span>
                </div>
            ) : (
                <img
                    src={src}
                    alt={alt}
                    loading={loading}
                    decoding="async"
                    className={styles.image}
                    onError={() => setFailedSrc(src)}
                />
            )}
        </div>
    );
}