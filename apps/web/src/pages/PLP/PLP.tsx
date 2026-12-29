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

import styles from "./PLP.module.css";

// Ensambla el catálogo, los filtros, el ordenamiento,
// la presentación, la paginación y la compartición.
//
// La URL es la fuente de verdad de las preferencias.
// React Query administra los datos obtenidos del backend.
//
// El tipo de vista únicamente modifica la presentación
// y no forma parte de la consulta de productos.
//
// Compartir conserva el contexto actual del catálogo
// y el identificador del carrito cuando existe.

export function PLP() {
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
    );

    const availableFilters = data?.filters ?? [];

    const isLoading =
        isPending || isPlaceholderData;

    return (
        <section className={styles.page}>
            <header className={styles.header}>
                <h1>Todos los productos</h1>

                <p>
                    Encuentra productos de todos nuestros departamentos.
                </p>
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
                            title="Cargando productos"
                        />
                    ) : isError ? (
                        <FeedbackMessage
                            variant="error"
                            title="No pudimos cargar los productos"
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
                            description="Intenta modificar los filtros seleccionados."
                            actionLabel={
                                hasFilters
                                    ? "Limpiar filtros"
                                    : page > 1
                                        ? "Volver a la primera página"
                                        : undefined
                            }
                            onAction={
                                hasFilters
                                    ? clearFilters
                                    : page > 1
                                        ? () => setPage(1)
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