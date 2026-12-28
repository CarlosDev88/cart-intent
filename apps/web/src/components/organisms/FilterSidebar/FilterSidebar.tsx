import type {
    FilterQuery,
    FilterResponse,
} from "@cart-intent/shared";

import { Button } from "../../atoms/Button";

import { FilterSection } from "../../molecules/FilterSection";
import { FilterOption } from "../../molecules/FilterOption";
import { ColorFilter } from "../../molecules/ColorFilter";
import { PriceRangeFilter } from "../../molecules/PriceRangeFilter";

import {
    toggleFilterOption,
    writeFilterParams,
} from "../../../utils/filterParams";

import styles from "./FilterSidebar.module.css";

interface FilterSidebarProps {
    availableFilters: FilterResponse;
    filters: FilterQuery;
    onChange: (filters: FilterQuery) => void;
    onClear: () => void;
    showTitle?: boolean;
}

// Construye dinámicamente el panel utilizando los filtros
// definidos por el backend.
//
// Puede trabajar con filtros aplicados en escritorio
// o con selecciones temporales dentro del drawer móvil.

export function FilterSidebar({
    availableFilters,
    filters,
    onChange,
    onClear,
    showTitle = true,
}: FilterSidebarProps) {
    const hasFilters =
        writeFilterParams(filters).toString() !== "";

    return (
        <aside
            className={styles.sidebar}
            aria-label="Filtros del catálogo"
        >
            {(showTitle || hasFilters) && (
                <div className={styles.header}>
                    {showTitle && <h2>Filtrado por</h2>}

                    {hasFilters && (
                        <Button
                            variant="text"
                            onClick={onClear}
                        >
                            Limpiar filtros
                        </Button>
                    )}
                </div>
            )}

            {availableFilters.map((filter) => {
                // Filtro de rango de precios.
                if (filter.type === "range") {
                    if (!filter.range) return null;

                    return (
                        <FilterSection
                            key={filter.key}
                            title={filter.label}
                            scrollable={false}
                        >
                            <PriceRangeFilter
                                key={[
                                    filter.range.min,
                                    filter.range.max,
                                    filters.min,
                                    filters.max,
                                ].join(":")}
                                range={filter.range}
                                selectedMin={filters.min}
                                selectedMax={filters.max}
                                onApply={(min, max) =>
                                    onChange({
                                        ...filters,
                                        min,
                                        max,
                                    })
                                }
                            />
                        </FilterSection>
                    );
                }

                // No mostramos filtros sin opciones.
                if (filter.values.length === 0) {
                    return null;
                }

                // Filtros de color con representación visual.
                if (
                    filter.type === "checkbox" &&
                    filter.key === "color"
                ) {
                    return (
                        <FilterSection
                            key={filter.key}
                            title={filter.label}
                        >
                            <ColorFilter
                                options={filter.values}
                                selectedValues={
                                    filters.color ?? []
                                }
                                onToggle={(value) =>
                                    onChange(
                                        toggleFilterOption(
                                            filters,
                                            "color",
                                            value,
                                        ),
                                    )
                                }
                            />
                        </FilterSection>
                    );
                }

                // Departamento, categoría, marca y talla.
                return (
                    <FilterSection
                        key={filter.key}
                        title={filter.label}
                    >
                        {filter.values.map((option) => (
                            <FilterOption
                                key={option.value}
                                option={option}
                                selected={
                                    filter.key === "dept"
                                        ? filters.dept === option.value
                                        : (
                                            filters[filter.key] ?? []
                                        ).includes(option.value)
                                }
                                depth={
                                    "depth" in option
                                        ? option.depth
                                        : 0
                                }
                                onToggle={(value) =>
                                    onChange(
                                        toggleFilterOption(
                                            filters,
                                            filter.key,
                                            value,
                                        ),
                                    )
                                }
                            />
                        ))}
                    </FilterSection>
                );
            })}
        </aside>
    );
}