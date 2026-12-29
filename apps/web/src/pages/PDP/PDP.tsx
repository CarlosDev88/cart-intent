import { CartLink } from "../../components/atoms/CartLink";
import {
    useLocation,
    useParams,
} from "react-router-dom";

import type { ProductDetail } from "@cart-intent/shared";

import {
    ProductInformation,
} from "../../components/organisms/ProductInformation";

import {
    ProductGallery,
} from "../../components/molecules/ProductGallery";

import {
    ProductSpecifications,
} from "../../components/molecules/ProductSpecifications";

import {
    FeedbackMessage,
} from "../../components/molecules/FeedbackMessage";

import { useProductDetail } from "../../hooks/useProductDetail";
import { useSkuSelection } from "../../hooks/useSkuSelection";

import {
    RecommendationShelf,
} from "../../components/organisms/RecommendationShelf";

import styles from "./PDP.module.css";

function getReturnPath(state: unknown): string {
    if (
        typeof state === "object" &&
        state !== null &&
        "catalogReturnTo" in state &&
        typeof state.catalogReturnTo === "string" &&
        /^\/(?:s)?(?:\?|$)/.test(state.catalogReturnTo)
    ) {
        return state.catalogReturnTo;
    }

    return "/";
}

interface ProductContentProps {
    product: ProductDetail;
}

// Al cambiar de producto reiniciamos la selección local
// de variantes mediante la key asignada por la PDP.

function ProductContent({
    product,
}: ProductContentProps) {
    const selection = useSkuSelection(product);

    const sku = selection.previewSku;

    const images = sku?.images.length
        ? sku.images
        : product.thumbnail
            ? [product.thumbnail]
            : [];

    return (
        <>
            <nav aria-label="Ruta de navegación">
                <ol className={styles.breadcrumb}>
                    <li>
                        <CartLink to="/">Inicio</CartLink>
                    </li>

                    <li>{product.category.name}</li>

                    <li aria-current="page">
                        {product.name}
                    </li>
                </ol>
            </nav>

            <div className={styles.layout}>
                <ProductGallery
                    key={sku?.id ?? product.id}
                    images={images}
                    productName={product.name}
                />

                <ProductInformation
                    product={product}
                    selection={selection}
                />
            </div>

            <RecommendationShelf
                placement="pdp"
                productId={product.id}
            />

            <ProductSpecifications product={product} />
        </>
    );
}

export function PDP() {
    const { productId } = useParams();

    const location = useLocation();

    const returnPath = getReturnPath(location.state);

    const {
        data,
        isPending,
        isError,
        invalidId,
        notFound,
        refetch,
    } = useProductDetail(productId);

    return (
        <section className={styles.page}>
            <div>
                <CartLink
                    to={returnPath}
                    className={styles.back}
                >
                    ← Volver a resultados
                </CartLink>
            </div>

            {invalidId || notFound ? (
                <FeedbackMessage
                    variant="error"
                    title="Producto no encontrado"
                    description="El producto solicitado no está disponible en el catálogo."
                />
            ) : isPending ? (
                <FeedbackMessage
                    variant="loading"
                    title="Cargando producto"
                />
            ) : isError || !data ? (
                <FeedbackMessage
                    variant="error"
                    title="No pudimos cargar el producto"
                    description="Intenta nuevamente."
                    actionLabel="Reintentar"
                    onAction={() => {
                        void refetch();
                    }}
                />
            ) : (
                <ProductContent
                    key={data.id}
                    product={data}
                />
            )}
        </section>
    );
}
