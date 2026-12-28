import { Button } from "../../atoms/Button";
import { Icon } from "../../atoms/Icon";

import styles from "./Pagination.module.css";

interface PaginationProps {
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
}

// Presenta los controles de paginación.
// Delega el cambio de página al componente consumidor.

export function Pagination({
    page,
    totalPages,
    onPageChange,
}: PaginationProps) {
    if (totalPages <= 1) return null;

    return (
        <nav
            className={styles.pagination}
            aria-label="Paginación de productos"
        >
            <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
            >
                <Icon name="chevronLeft" />
                Anterior
            </Button>

            <span
                className={styles.indicator}
                aria-live="polite"
            >
                Página {page} de {totalPages}
            </span>

            <Button
                variant="secondary"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
            >
                Siguiente
                <Icon name="chevronRight" />
            </Button>
        </nav>
    );
}