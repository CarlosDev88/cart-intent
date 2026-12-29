import {
    useEffect,
    useRef,
    type ReactNode,
} from "react";

import { Button } from "../../atoms/Button";
import { IconButton } from "../../atoms/IconButton";

import { CartItem } from "../../molecules/CartItem";
import { CartSummary } from "../../molecules/CartSummary";
import { FeedbackMessage } from "../../molecules/FeedbackMessage";

import { useCart } from "../../../hooks/useCart";

import styles from "./MiniCart.module.css";

interface MiniCartProps {
    recommendations?: ReactNode;
}

// Dialogo compartido del carrito.
//
// El contenido permanece sincronizado con el OrderForm.
// El encabezado y el resumen permanecen visibles mientras
// el usuario desplaza las líneas del carrito.

export function MiniCart({
    recommendations,
}: MiniCartProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    const {
        orderFormId,
        orderForm,

        isOpen,
        isLoading,
        isMutating,
        hasLoadError,

        error,
        clearError,

        closeCart,
        refreshCart,
        setQuantity,
    } = useCart();

    const items = orderForm?.items ?? [];
    const messages = orderForm?.messages ?? [];

    const hasUnavailableItems = items.some(
        (item) => !item.available,
    );

    // El diálogo nativo mantiene el foco dentro del panel.
    // También bloqueamos el desplazamiento de la página.

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog || !isOpen) return;

        const previousOverflow =
            document.body.style.overflow;

        if (!dialog.open) {
            dialog.showModal();
        }

        document.body.style.overflow = "hidden";

        return () => {
            if (dialog.open) {
                dialog.close();
            }

            document.body.style.overflow =
                previousOverflow;

            // Si el botón que abrió el diálogo desapareció
            // al añadir el producto, recuperamos el foco
            // mediante el botón global del carrito.

            if (document.activeElement === document.body) {
                document
                    .getElementById("cart-trigger")
                    ?.focus();
            }
        };
    }, [isOpen]);

    return (
        <dialog
            ref={dialogRef}
            className={styles.dialog}
            aria-labelledby="minicart-title"
            onCancel={(event) => {
                event.preventDefault();
                closeCart();
            }}
        >
            <div className={styles.header}>
                <h2
                    id="minicart-title"
                    className={styles.title}
                >
                    Tu carrito
                </h2>

                <IconButton
                    icon="close"
                    label="Cerrar carrito"
                    variant="text"
                    iconSize={24}
                    onClick={closeCart}
                />
            </div>

            <div
                className={styles.body}
                aria-busy={isMutating}
            >
                {error && (
                    <div
                        className={styles.error}
                        role="alert"
                    >
                        <p>{error}</p>

                        <IconButton
                            icon="close"
                            label="Cerrar mensaje de error"
                            variant="text"
                            onClick={clearError}
                        />
                    </div>
                )}

                {isLoading ? (
                    <FeedbackMessage
                        variant="loading"
                        title="Cargando carrito"
                    />
                ) : hasLoadError && !orderForm ? (
                    <FeedbackMessage
                        variant="error"
                        title="No pudimos cargar el carrito"
                        actionLabel="Reintentar"
                        onAction={refreshCart}
                    />
                ) : items.length === 0 ? (
                    <FeedbackMessage
                        variant="empty"
                        title="Tu carrito está vacío"
                        description="Agrega productos para continuar."
                    />
                ) : (
                    <>
                        {hasUnavailableItems && (
                            <div
                                className={styles.warning}
                                role="status"
                            >
                                Algunos productos
                                presentan cambios de
                                disponibilidad.
                            </div>
                        )}

                        <ul
                            className={styles.items}
                            aria-label="Productos del carrito"
                        >
                            {items.map((item) => (
                                <li key={item.skuId}>
                                    <CartItem
                                        item={item}
                                        messages={messages.filter(
                                            (message) =>
                                                message.skuId === item.skuId,
                                        )}
                                        disabled={isMutating}
                                        onQuantityChange={(quantity) => {
                                            void setQuantity(
                                                item.skuId,
                                                quantity,
                                            );
                                        }}
                                    />
                                </li>
                            ))}
                        </ul>

                        {/* Espacio reservado para el motor
                            de recomendaciones contextuales. */}

                        <section
                            className={styles.recommendations}
                            aria-label="Recomendaciones"
                        >
                            <h3>Completa tu compra</h3>

                            {recommendations ?? (
                                <p className={styles.pending}>
                                    Recomendaciones próximamente.
                                </p>
                            )}
                        </section>
                    </>
                )}
            </div>

            {orderForm || !orderFormId ? (
                <CartSummary
                    value={orderForm?.value ?? 0}
                    totalQuantity={
                        orderForm?.totalQuantity ?? 0
                    }
                    hasUnavailableItems={
                        hasUnavailableItems
                    }
                    onContinueShopping={closeCart}
                />
            ) : (
                <div className={styles.footer}>
                    <Button
                        variant="secondary"
                        fullWidth
                        onClick={closeCart}
                    >
                        Seguir comprando
                    </Button>
                </div>
            )}
        </dialog>
    );
}