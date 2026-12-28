import type {
    FilterOption as CatalogFilterOption,
} from "@cart-intent/shared";

import { FilterOption } from "../FilterOption";

import styles from "./ColorFilter.module.css";

interface ColorFilterProps {
    options: CatalogFilterOption[];
    selectedValues: string[];
    onToggle: (value: string) => void;
}

// Presenta los colores disponibles con una muestra visual.
// Reutiliza FilterOption para mantener etiquetas,
// conteos y selección accesible mediante teclado.

export function ColorFilter({
    options,
    selectedValues,
    onToggle,
}: ColorFilterProps) {
    return (
        <div className={styles.colors}>
            {options.map((option) => (
                <div
                    key={option.value}
                    className={styles.color}
                >
                    <span
                        className={styles.swatch}
                        style={{
                            backgroundColor: option.value,
                        }}
                        aria-hidden="true"
                    />

                    <FilterOption
                        option={option}
                        selected={selectedValues.includes(
                            option.value,
                        )}
                        onToggle={onToggle}
                    />
                </div>
            ))}
        </div>
    );
}