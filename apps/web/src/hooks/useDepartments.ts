import { useProducts } from "./useProducts";

// Recupera los departamentos del catálogo sin filtros.
//
// La navegación principal debe permanecer independiente
// de los filtros, la paginación y el ordenamiento de la PLP.
//
// Reutilizamos la consulta y la caché del catálogo inicial
// sin crear un endpoint ni un servicio adicional.

export function useDepartments() {
    const {
        data,
        isPending,
        isError,
        refetch,
    } = useProducts(1);

    const departmentFilter = data?.filters.find(
        (filter) => filter.key === "dept",
    );

    const departments =
        departmentFilter?.type === "category"
            ? departmentFilter.values
            : [];

    return {
        departments,
        isPending,
        isError,
        refetch,
    };
}