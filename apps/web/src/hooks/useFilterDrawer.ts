import {
    useEffect,
    useRef,
    useState,
} from "react";

import type { FilterQuery } from "@cart-intent/shared";

// Administra la apertura del drawer y las selecciones
// temporales antes de aplicar los filtros.

export function useFilterDrawer() {
    const dialogRef = useRef<HTMLDialogElement>(null);

    const [isOpen, setIsOpen] = useState(false);

    const [draftFilters, setDraftFilters] =
        useState<FilterQuery>({});

    const [error, setError] = useState<string | null>(null);

    // Sincroniza el estado de React con el diálogo nativo.
    // Mientras está abierto, bloqueamos el scroll de la página.

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog || !isOpen) return;

        if (!dialog.open) {
            dialog.showModal();
        }

        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;

            if (dialog.open) {
                dialog.close();
            }
        };
    }, [isOpen]);

    function open(filters: FilterQuery): void {
        setDraftFilters(filters);
        setError(null);
        setIsOpen(true);
    }

    function close(): void {
        setError(null);
        setIsOpen(false);
    }

    function updateDraft(filters: FilterQuery): void {
        setDraftFilters(filters);
        setError(null);
    }

    // Limpiar filtros es una acción inmediata.
    // Actualiza tanto la URL como la selección temporal.

    function clearDraft(
        onApply: (filters: FilterQuery) => boolean,
    ): void {
        if (onApply({})) {
            updateDraft({});
        } else {
            setError("No se pudieron limpiar los filtros.");
        }
    }

    function confirm(
        onApply: (filters: FilterQuery) => boolean,
    ): void {
        if (onApply(draftFilters)) {
            close();
        } else {
            setError("Revisa los filtros seleccionados.");
        }
    }

    return {
        dialogRef,
        isOpen,
        draftFilters,
        error,
        open,
        close,
        updateDraft,
        clearDraft,
        confirm,
    };
}