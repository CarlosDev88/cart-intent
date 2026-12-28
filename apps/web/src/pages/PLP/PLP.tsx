import { ProductGrid } from "../../components/organisms/ProductGrid";
import { Pagination } from "../../components/molecules/Pagination";
import { FeedbackMessage } from "../../components/molecules/FeedbackMessage";

import { useProducts } from "../../hooks/useProducts";
import { usePagination } from "../../hooks/usePagination";

import styles from "./PLP.module.css";

// Ensambla los componentes del listado de productos.
// Delega las consultas y la paginación a los hooks.

export function PLP() {
    const { page, setPage } = usePagination();

    const {
        data,
        isPending,
        isError,
        refetch,
    } = useProducts(page);

    return (
        <section className={styles.page}>
            <header className={styles.header}>
                <h1>Todos los productos</h1>

                <p>
                    Encuentra productos de todos nuestros departamentos.
                </p>
            </header>

            {isPending ? (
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
            ) : data.products.length === 0 ? (
                <FeedbackMessage
                    variant="empty"
                    title="No se encontraron productos"
                    description="No hay productos disponibles en esta página."
                    actionLabel="Volver a la primera página"
                    onAction={() => setPage(1)}
                />
            ) : (
                <>
                    <p className={styles.results}>
                        {data.total} resultados
                    </p>

                    <ProductGrid products={data.products} />

                    <Pagination
                        page={page}
                        totalPages={data.totalPages}
                        onPageChange={setPage}
                    />
                </>
            )}
        </section>
    );
}