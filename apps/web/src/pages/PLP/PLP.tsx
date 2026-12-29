import { ProductGrid } from "../../components/organisms/ProductGrid";
import { FilterSidebar } from "../../components/organisms/FilterSidebar";
import { FilterDrawer } from "../../components/organisms/FilterDrawer";
import { CatalogToolbar } from "../../components/organisms/CatalogToolbar";

import { Pagination } from "../../components/molecules/Pagination";
import { FeedbackMessage } from "../../components/molecules/FeedbackMessage";
import { ShareButton } from "../../components/molecules/ShareButton";

import { useProducts } from "../../hooks/useProducts";
import { usePagination } from "../../hooks/usePagination";
import { useCatalogFilters } from "../../hooks/useCatalogFilters";
import { useCatalogToolbar } from "../../hooks/useCatalogToolbar";
import { useCatalogSearch } from "../../hooks/useCatalogSearch";

import styles from "./PLP.module.css";

// Ensambla el catálogo general y los resultados
// del motor de búsqueda híbrida.
//
// La URL es la fuente de verdad de la búsqueda,
// filtros, ordenamiento, vista, paginación y carrito.
//
// React Query administra las consultas remotas,
// la caché y la cancelación de solicitudes obsoletas.

export function PLP() {
    const {
        query,
        clearSearch,
    } = useCatalogSearch();

    const {
        page,
        setPage,
    } = usePagination();

    const {
        filters,
        hasFilters,
        applyFilters,
        clearFilters,
    } = useCatalogFilters();

    const {
        sort,
        view,
        setSort,
        setView,
    } = useCatalogToolbar();

    const {
        data,
        isPending,
        isPlaceholderData,
        isError,
        refetch,
    } = useProducts(
        page,
        filters,
        sort,
        query,
    );

    const isSearch = query.length > 0;

    const isLoading =
        isPending || isPlaceholderData;

    // No presentamos facetas pertenecientes a una
    // consulta anterior mientras se cargan los resultados.

    const availableFilters =
        isLoading || isError
            ? []
            : data?.filters ?? [];

    const matchMode =
        isSearch &&
            !isLoading &&
            !isError &&
            data &&
            "matchMode" in data
            ? data.matchMode
            : undefined;

    return (
        <section className={styles.page}>
            <header className={styles.header}>
                <h1>
                    {isSearch
                        ? `Resultados para “${query}”`
                        : "Todos los productos"}
                </h1>

                <p>
                    {isSearch
                        ? "Encuentra productos relacionados con tu búsqueda."
                        : "Encuentra productos de todos nuestros departamentos."}
                </p>

                {matchMode === "relaxed" && (
                    <p role="status">
                        No encontramos coincidencias con todos los términos.
                        Mostramos resultados relacionados.
                    </p>
                )}

                {matchMode === "semantic" && (
                    <p role="status">
                        Mostramos productos relacionados con el significado de tu búsqueda.
                    </p>
                )}
            </header>

            <div className={styles.layout}>
                {/* Filtros de escritorio */}

                <div className={styles.desktopFilters}>
                    <FilterSidebar
                        availableFilters={availableFilters}
                        filters={filters}
                        onChange={applyFilters}
                        onClear={clearFilters}
                    />
                </div>

                {/* Contenido del catálogo */}

                <div className={styles.catalog}>
                    <div className={styles.catalogHeader}>
                        {!isLoading && !isError && data && (
                            <p className={styles.results}>
                                {data.total} resultados
                            </p>
                        )}

                        {/* Controles de presentación,
                            compartición y filtros móviles */}

                        <div className={styles.toolbarContainer}>
                            <CatalogToolbar
                                sort={sort}
                                view={view}
                                onSortChange={setSort}
                                onViewChange={setView}
                                shareControl={<ShareButton />}
                                filterControl={
                                    <div className={styles.mobileFilters}>
                                        <FilterDrawer
                                            availableFilters={availableFilters}
                                            filters={filters}
                                            onApply={applyFilters}
                                        />
                                    </div>
                                }
                            />
                        </div>
                    </div>

                    {isLoading ? (
                        <FeedbackMessage
                            variant="loading"
                            title={
                                isSearch
                                    ? "Buscando productos"
                                    : "Cargando productos"
                            }
                        />
                    ) : isError ? (
                        <FeedbackMessage
                            variant="error"
                            title={
                                isSearch
                                    ? "No pudimos completar la búsqueda"
                                    : "No pudimos cargar los productos"
                            }
                            description="Intenta nuevamente."
                            actionLabel="Reintentar"
                            onAction={() => {
                                void refetch();
                            }}
                        />
                    ) : !data || data.products.length === 0 ? (
                        <FeedbackMessage
                            variant="empty"
                            title="No se encontraron productos"
                            description={
                                hasFilters
                                    ? "Intenta modificar los filtros seleccionados."
                                    : isSearch
                                        ? "Prueba con otro término de búsqueda."
                                        : "No hay productos disponibles."
                            }
                            actionLabel={
                                hasFilters
                                    ? "Limpiar filtros"
                                    : page > 1
                                        ? "Volver a la primera página"
                                        : isSearch
                                            ? "Ver todos los productos"
                                            : undefined
                            }
                            onAction={
                                hasFilters
                                    ? clearFilters
                                    : page > 1
                                        ? () => setPage(1)
                                        : isSearch
                                            ? clearSearch
                                            : undefined
                            }
                        />
                    ) : (
                        <>
                            <ProductGrid
                                products={data.products}
                                view={view}
                            />

                            <Pagination
                                page={page}
                                totalPages={data.totalPages}
                                onPageChange={setPage}
                            />
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}