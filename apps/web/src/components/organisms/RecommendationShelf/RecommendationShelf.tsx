import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import { useCart } from "../../../hooks/useCart";
import {
    useRecommendations,
} from "../../../hooks/useRecommendations";

import { IconButton } from "../../atoms/IconButton";

import {
    RecommendationCard,
} from "../../molecules/RecommendationCard";

import {
    FeedbackMessage,
} from "../../molecules/FeedbackMessage";

import styles from "./RecommendationShelf.module.css";

interface RecommendationShelfProps {
    placement: "pdp" | "minicart";
    productId?: string;
}

interface ScrollState {
    canScrollLeft: boolean;
    canScrollRight: boolean;
}

// Organiza recomendaciones contextuales en una bandeja
// horizontal compartida por PDP y minicart.
//
// El contexto determina los resultados del backend.
// El carrito determina cuáles productos siguen siendo
// candidatos comercialmente válidos.

export function RecommendationShelf({
    placement,
    productId,
}: RecommendationShelfProps) {
    const listRef = useRef<HTMLUListElement>(null);

    const [scrollState, setScrollState] =
        useState<ScrollState>({
            canScrollLeft: false,
            canScrollRight: false,
        });

    const {
        orderFormId,
        orderForm,

        isOpen,
        isLoading,
        isMutating,
    } = useCart();

    const isMiniCart = placement === "minicart";

    const cartItems = orderForm?.items ?? [];

    // Las recomendaciones del minicart solo se consultan
    // cuando el panel está abierto y contiene productos.

    const hasContext = isMiniCart
        ? Boolean(orderFormId && cartItems.length > 0)
        : Boolean(productId);

    const enabled =
        hasContext &&
        !isLoading &&
        !isMutating &&
        (!isMiniCart || isOpen);

    const {
        data,
        isPending,
        isFetching,
        isError,
        refetch,
    } = useRecommendations(
        {
            productId,
            orderFormId: orderFormId ?? undefined,
        },
        enabled,
    );

    // Protección adicional contra productos que ya están
    // en el carrito durante cambios de contexto.

    const cartProductIds = new Set(
        cartItems.map((item) => item.productId),
    );

    const recommendations =
        (data?.recommendations ?? []).filter(
            (recommendation) =>
                recommendation.product.available &&
                recommendation.product.id !== productId &&
                !cartProductIds.has(
                    recommendation.product.id,
                ),
        );

    const visibleCount = recommendations.length;

    const loading =
        isLoading ||
        isPending ||
        (isFetching && !isMutating);

    const showResults =
        hasContext &&
        !loading &&
        !isError &&
        visibleCount > 0 &&
        (!isMiniCart || isOpen);

    // Calcula si existen más tarjetas fuera del área
    // visible. Evita mostrar controles innecesarios.

    const updateScrollState = useCallback(() => {
        const list = listRef.current;

        if (!list) return;

        const next = {
            canScrollLeft: list.scrollLeft > 2,

            canScrollRight:
                list.scrollLeft + list.clientWidth <
                list.scrollWidth - 2,
        };

        setScrollState((previous) =>
            previous.canScrollLeft === next.canScrollLeft &&
                previous.canScrollRight === next.canScrollRight
                ? previous
                : next,
        );
    }, []);

    useEffect(() => {
        const list = listRef.current;

        if (!list || !showResults) return;

        const frame = requestAnimationFrame(
            updateScrollState,
        );

        const observer =
            typeof ResizeObserver !== "undefined"
                ? new ResizeObserver(updateScrollState)
                : undefined;

        observer?.observe(list);

        window.addEventListener(
            "resize",
            updateScrollState,
        );

        return () => {
            cancelAnimationFrame(frame);

            observer?.disconnect();

            window.removeEventListener(
                "resize",
                updateScrollState,
            );
        };
    }, [
        showResults,
        visibleCount,
        updateScrollState,
    ]);

    function scroll(direction: -1 | 1): void {
        const list = listRef.current;

        if (!list) return;

        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
        ).matches;

        list.scrollBy({
            left: direction * list.clientWidth * 0.85,
            behavior: reducedMotion ? "auto" : "smooth",
        });
    }

    if (!hasContext || (isMiniCart && !isOpen)) {
        return null;
    }

    const hasOverflow =
        scrollState.canScrollLeft ||
        scrollState.canScrollRight;

    const Heading = isMiniCart ? "h3" : "h2";

    return (
        <section
            aria-label="Recomendaciones"
            className={[
                styles.shelf,
                isMiniCart
                    ? styles.minicart
                    : styles.pdp,
            ].join(" ")}
        >
            <header className={styles.header}>
                <div className={styles.heading}>
                    <Heading className={styles.title}>
                        Completa tu compra
                    </Heading>

                    <p className={styles.description}>
                        Productos que complementan tu selección.
                    </p>
                </div>

                {showResults && hasOverflow && (
                    <div className={styles.navigation}>
                        <IconButton
                            icon="chevronLeft"
                            label="Recomendaciones anteriores"
                            disabled={!scrollState.canScrollLeft}
                            onClick={() => scroll(-1)}
                        />

                        <IconButton
                            icon="chevronRight"
                            label="Más recomendaciones"
                            disabled={!scrollState.canScrollRight}
                            onClick={() => scroll(1)}
                        />
                    </div>
                )}
            </header>

            <div aria-busy={loading || isMutating}>
                {loading ? (
                    <FeedbackMessage
                        variant="loading"
                        title="Cargando recomendaciones"
                    />
                ) : isError ? (
                    <FeedbackMessage
                        variant="error"
                        title="No pudimos cargar las recomendaciones"
                        actionLabel="Reintentar"
                        onAction={() => {
                            void refetch();
                        }}
                    />
                ) : visibleCount === 0 ? (
                    <p
                        className={styles.empty}
                        role="status"
                    >
                        No hay complementos disponibles.
                    </p>
                ) : (
                    <ul
                        ref={listRef}
                        className={styles.list}
                        aria-label="Productos complementarios"
                        role="list"
                        tabIndex={hasOverflow ? 0 : undefined}
                        onScroll={updateScrollState}
                    >
                        {recommendations.map(
                            (recommendation) => (
                                <li key={recommendation.product.id}>
                                    <RecommendationCard
                                        recommendation={recommendation}
                                        placement={placement}
                                    />
                                </li>
                            ),
                        )}
                    </ul>
                )}
            </div>
        </section>
    );
}