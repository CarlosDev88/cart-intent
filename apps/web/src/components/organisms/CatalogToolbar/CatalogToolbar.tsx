import type { ReactNode } from "react";
import type { ProductSort } from "@cart-intent/shared";

import type {
    CatalogView,
} from "../../../hooks/useCatalogToolbar";

import { SortSelector } from "../../molecules/SortSelector";
import { ViewSelector } from "../../molecules/ViewSelector";

import styles from "./CatalogToolbar.module.css";

interface CatalogToolbarProps {
    sort: ProductSort;
    view: CatalogView;

    onSortChange: (sort: ProductSort) => void;
    onViewChange: (view: CatalogView) => void;

    filterControl?: ReactNode;
}

// Agrupa los controles de presentación del catálogo.
//
// Recibe su estado y eventos desde la PLP, sin gestionar
// directamente la URL ni realizar consultas al backend.
//
// Permite incorporar el control de filtros para celulares
// y tabletas sin acoplarse al funcionamiento del drawer.

export function CatalogToolbar({
    sort,
    view,
    onSortChange,
    onViewChange,
    filterControl,
}: CatalogToolbarProps) {
    return (
        <div
            className={styles.toolbar}
            role="group"
            aria-label="Controles del catálogo"
        >
            {filterControl}

            <div className={styles.sort}>
                <SortSelector
                    value={sort}
                    onChange={onSortChange}
                />
            </div>

            <ViewSelector
                value={view}
                onChange={onViewChange}
            />
        </div>
    );
}