import { useId } from "react";

import type {
    FilterQuery,
    FilterResponse,
} from "@cart-intent/shared";

import { Button } from "../../atoms/Button";
import { Icon } from "../../atoms/Icon";
import { IconButton } from "../../atoms/IconButton";

import { FilterSidebar } from "../FilterSidebar";

import { useFilterDrawer } from "../../../hooks/useFilterDrawer";

import styles from "./FilterDrawer.module.css";

interface FilterDrawerProps {
    availableFilters: FilterResponse;
    filters: FilterQuery;
    onApply: (filters: FilterQuery) => boolean;
}

// Presenta los filtros dentro de un diálogo móvil.
// Reutiliza el sidebar y delega la gestión del diálogo
// y las selecciones temporales al hook.

export function FilterDrawer({
    availableFilters,
    filters,
    onApply,
}: FilterDrawerProps) {
    const titleId = useId();

    const {
        dialogRef,
        isOpen,
        draftFilters,
        error,
        open,
        close,
        updateDraft,
        clearDraft,
        confirm,
    } = useFilterDrawer();

    return (
        <>
            <Button
                variant="secondary"
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                onClick={() => open(filters)}
            >
                <Icon name="filter" size={18} />
                Filtrar
            </Button>

            <dialog
                ref={dialogRef}
                className={styles.dialog}
                aria-labelledby={titleId}
                onCancel={(event) => {
                    event.preventDefault();
                    close();
                }}
            >
                <header className={styles.header}>
                    <h2 id={titleId}>Filtrado por</h2>

                    <IconButton
                        icon="close"
                        label="Cerrar filtros"
                        variant="text"
                        onClick={close}
                    />
                </header>

                <div className={styles.content}>
                    <FilterSidebar
                        availableFilters={availableFilters}
                        filters={draftFilters}
                        onChange={updateDraft}
                        onClear={() => clearDraft(onApply)}
                        showTitle={false}
                    />
                </div>

                <footer className={styles.footer}>
                    {error && (
                        <p
                            className={styles.error}
                            role="alert"
                        >
                            {error}
                        </p>
                    )}

                    <Button
                        fullWidth
                        onClick={() => confirm(onApply)}
                    >
                        Filtrar
                    </Button>
                </footer>
            </dialog>
        </>
    );
}