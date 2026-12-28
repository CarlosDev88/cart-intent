import type {
    CatalogView,
} from "../../../hooks/useCatalogToolbar";

import { IconButton } from "../../atoms/IconButton";

import styles from "./ViewSelector.module.css";

interface ViewSelectorProps {
    value: CatalogView;
    onChange: (view: CatalogView) => void;
}

// Permite cambiar la presentación del catálogo entre
// cuadrícula y listado.
//
// Utiliza aria-pressed para comunicar la opción activa
// a los lectores de pantalla.

export function ViewSelector({
    value,
    onChange,
}: ViewSelectorProps) {
    return (
        <div
            className={styles.selector}
            role="group"
            aria-label="Tipo de vista"
        >
            <span
                className={styles.label}
                aria-hidden="true"
            >
                Vista:
            </span>

            <div className={styles.buttons}>
                <IconButton
                    type="button"
                    icon="grid"
                    label="Vista cuadrícula"
                    title="Vista cuadrícula"
                    variant={
                        value === "grid"
                            ? "primary"
                            : "secondary"
                    }
                    aria-pressed={value === "grid"}
                    className={styles.button}
                    onClick={() => onChange("grid")}
                />

                <IconButton
                    type="button"
                    icon="list"
                    label="Vista listado"
                    title="Vista listado"
                    variant={
                        value === "list"
                            ? "primary"
                            : "secondary"
                    }
                    aria-pressed={value === "list"}
                    className={styles.button}
                    onClick={() => onChange("list")}
                />
            </div>
        </div>
    );
}