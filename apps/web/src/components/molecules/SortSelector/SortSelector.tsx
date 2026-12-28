import {
    productSortSchema,
    type ProductSort,
} from "@cart-intent/shared";

import { Select } from "../../atoms/Select";

import styles from "./SortSelector.module.css";

interface SortSelectorProps {
    value: ProductSort;
    onChange: (sort: ProductSort) => void;
}

const sortOptions: {
    value: ProductSort;
    label: string;
}[] = [
        { value: "default", label: "Predeterminado" },
        { value: "price-asc", label: "Menor precio" },
        { value: "price-desc", label: "Mayor precio" },
        { value: "name-asc", label: "Nombre A-Z" },
        { value: "name-desc", label: "Nombre Z-A" },
    ];

export function SortSelector({
    value,
    onChange,
}: SortSelectorProps) {
    return (
        <div className={styles.selector}>
            <span
                className={styles.label}
                aria-hidden="true"
            >
                Ordenar por:
            </span>

            <div className={styles.control}>
                <span
                    className={styles.mobileIcon}
                    aria-hidden="true"
                >
                    ⇵
                </span>

                <div className={styles.nativeControl}>
                    <Select
                        label="Ordenar por"
                        hideLabel
                        value={value}
                        onChange={(event) => {
                            const result = productSortSchema.safeParse(
                                event.currentTarget.value,
                            );

                            if (result.success) {
                                onChange(result.data);
                            }
                        }}
                    >
                        {sortOptions.map((option) => (
                            <option
                                key={option.value}
                                value={option.value}
                            >
                                {option.label}
                            </option>
                        ))}
                    </Select>
                </div>
            </div>
        </div>
    );
}