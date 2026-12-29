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
    shareControl?: ReactNode;
}

// Agrupa los controles de presentación del catálogo.
//
// Recibe su estado y eventos desde la PLP, sin gestionar
// directamente la URL ni realizar consultas al backend.
//
// Los controles de filtros y compartición se incorporan
// como componentes independientes.

export function CatalogToolbar({
    sort,
    view,
    onSortChange,
    onViewChange,
    filterControl,
    shareControl,
}: CatalogToolbarProps) {
    return (
        <div
            className={styles.toolbar}
            role="group"
            aria-label="Controles del catálogo"
        >
            {filterControl}

            {shareControl}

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