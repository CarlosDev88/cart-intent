import {
    filterQuerySchema,
    type FilterQuery,
} from "@cart-intent/shared";

// Identificamos los filtros que permiten selección múltiple.

const MULTIPLE_FILTER_KEYS = [
    "category",
    "brand",
    "color",
    "sizeAttr",
] as const;

const FILTER_KEYS = [
    "dept",
    ...MULTIPLE_FILTER_KEYS,
    "min",
    "max",
] as const;

// Recupera valores individuales o múltiples desde la URL.

function readParam(
    params: URLSearchParams,
    key: string,
): string | string[] | undefined {
    const values = params.getAll(key);

    if (values.length === 0) return undefined;

    return values.length === 1
        ? values[0]
        : values;
}

// Transforma los parámetros de la URL en filtros válidos.
// Reutiliza exactamente el mismo esquema del backend.

export function parseFilterParams(
    params: URLSearchParams,
): FilterQuery {
    const rawFilters = Object.fromEntries(
        FILTER_KEYS.map((key) => [
            key,
            readParam(params, key),
        ]),
    );

    const result = filterQuerySchema.safeParse(rawFilters);

    return result.success
        ? result.data
        : {};
}

// Transforma los filtros en parámetros de URL.
// Conserva parámetros ajenos a los filtros, como page y q.

export function writeFilterParams(
    filters: FilterQuery,
    currentParams = new URLSearchParams(),
): URLSearchParams {
    const params = new URLSearchParams(currentParams);

    // Eliminamos los filtros anteriores.
    for (const key of FILTER_KEYS) {
        params.delete(key);
    }

    // Departamento: selección única.
    if (filters.dept) {
        params.set("dept", filters.dept);
    }

    // Selección múltiple: eliminamos duplicados y ordenamos
    // para mantener URLs consistentes.
    for (const key of MULTIPLE_FILTER_KEYS) {
        const values = [
            ...new Set(filters[key] ?? []),
        ].sort();

        for (const value of values) {
            params.append(key, value);
        }
    }

    // Rango de precios.
    if (filters.min !== undefined) {
        params.set("min", String(filters.min));
    }

    if (filters.max !== undefined) {
        params.set("max", String(filters.max));
    }

    return params;
}

export type OptionFilterKey =
    | "dept"
    | "category"
    | "brand"
    | "color"
    | "sizeAttr";

// Selecciona o deselecciona una opción sin modificar
// directamente el objeto original de filtros.

export function toggleFilterOption(
    filters: FilterQuery,
    key: OptionFilterKey,
    value: string,
): FilterQuery {
    // Solo permitimos un departamento seleccionado.
    // Al cambiarlo, limpiamos las categorías anteriores.
    if (key === "dept") {
        return {
            ...filters,
            dept: filters.dept === value
                ? undefined
                : value,
            category: undefined,
        };
    }

    // Los demás filtros permiten seleccionar varios valores.
    const selected = filters[key] ?? [];

    const nextValues = selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value];

    return {
        ...filters,
        [key]: nextValues.length > 0
            ? nextValues
            : undefined,
    };
}