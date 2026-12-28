import type {
    FilterOption as CatalogFilterOption,
} from "@cart-intent/shared";

import { Checkbox } from "../../atoms/Checkbox";

import styles from "./FilterOption.module.css";

interface FilterOptionProps {
    option: CatalogFilterOption;
    selected: boolean;
    depth?: number;
    onToggle: (value: string) => void;
}

// Presenta una opción junto al número de productos asociados.
// La selección se controla desde el organismo consumidor.

export function FilterOption({
    option,
    selected,
    depth = 0,
    onToggle,
}: FilterOptionProps) {
    return (
        <div
            className={styles.option}
            style={{
                paddingInlineStart: Math.min(depth, 4) * 12,
            }}
        >
            <Checkbox
                label={`${option.label} (${option.quantity})`}
                checked={selected}
                disabled={option.quantity === 0 && !selected}
                onChange={() => onToggle(option.value)}
            />
        </div>
    );
}