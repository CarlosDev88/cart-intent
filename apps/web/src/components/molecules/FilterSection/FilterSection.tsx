import type { ReactNode } from "react";

import styles from "./FilterSection.module.css";

interface FilterSectionProps {
    title: string;
    children: ReactNode;
    scrollable?: boolean;
}

// Agrupa opciones de un filtro en una sección desplegable.
// Utiliza elementos nativos accesibles, sin lógica adicional.

export function FilterSection({
    title,
    children,
    scrollable = true,
}: FilterSectionProps) {
    return (
        <details className={styles.section} open>
            <summary className={styles.title}>
                {title}
            </summary>

            <div
                className={[
                    styles.content,
                    scrollable && styles.scrollable,
                ].filter(Boolean).join(" ")}
            >
                {children}
            </div>
        </details>
    );
}