import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";

import {
    useLocation,
    useNavigate,
    useNavigationType,
} from "react-router-dom";

import { CartContext } from "./cart.context";

import { useCartQuery } from "../hooks/useCartQuery";
import { useCartMutation } from "../hooks/useCartMutation";

import { ApiError } from "../services/api-client";

import {
    readOrderFormId,
    writeOrderFormId,
} from "../utils/cartParams";

import type { CartItemSeed } from "../utils/cartOptimistic";

interface CartProviderProps {
    children: ReactNode;
}

function getErrorMessage(error: unknown): string | null {
    if (!error) return null;

    if (error instanceof ApiError) {
        return error.message;
    }

    return "No pudimos completar la operación del carrito.";
}

function getCartNotice(state: unknown): string | null {
    if (
        typeof state === "object" &&
        state !== null &&
        "cartNotice" in state &&
        typeof state.cartNotice === "string"
    ) {
        return state.cartNotice;
    }

    return null;
}

// Administra el carrito compartido.
//
// La URL es la fuente de verdad del OrderFormId.
// React Query administra los datos remotos.
// El contexto expone acciones y estado visual.
//
// No utilizamos LocalStorage ni SessionStorage.
// El historial se conserva mediante una referencia
// temporal durante la navegación de la aplicación.

export function CartProvider({
    children,
}: CartProviderProps) {
    const location = useLocation();
    const navigate = useNavigate();
    const navigationType = useNavigationType();

    const [isOpen, setIsOpen] = useState(false);

    const latestLocation = useRef(location);

    useLayoutEffect(() => {
        latestLocation.current = location;
    }, [location]);

    const orderFormId = readOrderFormId(
        new URLSearchParams(location.search),
    );

    // Conservamos temporalmente el último identificador
    // para recuperar entradas del historial creadas
    // antes de que existiera el carrito.

    const lastCartId = useRef<string | null>(orderFormId);

    // Actualiza exclusivamente el identificador del carrito.
    // Conserva la ruta, filtros, paginación y estado existente.

    const replaceCartId = useCallback((
        id: string | null,
        notice?: string,
    ) => {
        const current = latestLocation.current;

        const params = writeOrderFormId(
            new URLSearchParams(current.search),
            id,
        );

        const search = params.toString();

        const previousState: unknown = current.state;

        const state =
            typeof previousState === "object" &&
                previousState !== null
                ? previousState
                : {};

        void navigate(
            {
                pathname: current.pathname,
                search: search ? `?${search}` : "",
                hash: current.hash,
            },
            {
                replace: true,
                state: {
                    ...state,
                    cartNotice: notice,
                },
            },
        );
    }, [navigate]);

    const mutation = useCartMutation({
        onCreated: (id) => {
            const currentId = readOrderFormId(
                new URLSearchParams(
                    latestLocation.current.search,
                ),
            );

            // No sustituimos otro carrito si el usuario
            // cambió de contexto durante la solicitud.

            if (!currentId) {
                lastCartId.current = id;
                replaceCartId(id);
            }
        },
    });

    const query = useCartQuery(
        orderFormId,
        mutation.isPending,
    );

    const orderForm = query.data;

    // Valida los identificadores del carrito y conserva
    // la continuidad durante la navegación del historial.

    useEffect(() => {
        if (mutation.isPending) return;

        const params = new URLSearchParams(
            location.search,
        );

        // Retiramos identificadores inválidos y evitamos
        // restaurarlos posteriormente desde el historial.

        if (
            params.has("orderFormId") &&
            !orderFormId
        ) {
            lastCartId.current = null;

            replaceCartId(
                null,
                "El identificador del carrito no es válido.",
            );

            return;
        }

        // Un carrito inexistente no debe reutilizarse.

        if (
            orderFormId &&
            query.error instanceof ApiError &&
            query.error.status === 404
        ) {
            lastCartId.current = null;

            replaceCartId(
                null,
                "El carrito solicitado ya no existe.",
            );

            return;
        }

        // Los identificadores explícitos de la URL
        // tienen prioridad sobre la referencia temporal.

        if (orderFormId) {
            lastCartId.current = orderFormId;
            return;
        }

        // Al retroceder o avanzar podemos recuperar una
        // entrada creada antes de que existiera el carrito.
        //
        // Restauramos exclusivamente el identificador,
        // conservando los demás parámetros de navegación.

        if (
            navigationType === "POP" &&
            lastCartId.current
        ) {
            replaceCartId(lastCartId.current);
        }
    }, [
        location.search,
        navigationType,
        orderFormId,
        query.error,
        mutation.isPending,
        replaceCartId,
    ]);

    const isLoading =
        orderFormId !== null &&
        query.isPending;

    const error =
        getErrorMessage(mutation.error) ??
        getErrorMessage(query.error) ??
        getCartNotice(location.state);

    function clearError(): void {
        mutation.reset();

        if (getCartNotice(location.state)) {
            replaceCartId(orderFormId);
        }
    }

    function refreshCart(): void {
        if (
            orderFormId &&
            !mutation.isPending
        ) {
            void query.refetch();
        }
    }

    function openCart(): void {
        setIsOpen(true);

        // Recuperamos la disponibilidad comercial vigente,
        // incluyendo cambios realizados desde otro navegador.

        refreshCart();
    }

    function closeCart(): void {
        setIsOpen(false);
    }

    async function setQuantity(
        skuId: string,
        quantity: number,
        newItem?: CartItemSeed,
    ): Promise<boolean> {
        const result = await mutation.setQuantity({
            orderFormId,
            skuId,
            quantity,
            newItem,
        });

        return result !== undefined;
    }

    async function addItem(
        skuId: string,
        quantity = 1,
        newItem?: CartItemSeed,
    ): Promise<boolean> {
        // No modificamos un carrito existente mientras
        // todavía desconocemos sus cantidades actuales.

        if (orderFormId && !orderForm) {
            return false;
        }

        const currentQuantity =
            orderForm?.items.find(
                (item) => item.skuId === skuId,
            )?.quantity ?? 0;

        const success = await setQuantity(
            skuId,
            currentQuantity + quantity,
            newItem,
        );

        // Abrimos el minicart solamente después de
        // confirmar correctamente la adición.

        if (success) {
            setIsOpen(true);
        }

        return success;
    }

    return (
        <CartContext.Provider
            value={{
                orderFormId,
                orderForm,

                isOpen,
                isLoading,

                isMutating: mutation.isPending,
                hasLoadError: query.isError,

                error,

                openCart,
                closeCart,

                clearError,
                refreshCart,

                addItem,
                setQuantity,
            }}
        >
            {children}
        </CartContext.Provider>
    );
}