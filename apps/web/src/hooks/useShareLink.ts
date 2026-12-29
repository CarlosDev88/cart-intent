import { useState } from "react";
import { useLocation } from "react-router-dom";

import { useCart } from "./useCart";

import { createShareUrl } from "../utils/shareUrl";

export type ShareStatus =
    | "idle"
    | "copied"
    | "manual-copy"
    | "shared"
    | "error";

interface ShareSnapshot {
    url: string;
    hasCart: boolean;
}

// Gestiona el enlace compartible y las acciones
// disponibles según las capacidades del navegador.
//
// Capturamos el contexto únicamente al abrir el diálogo.
// El enlace permanece estable mientras está abierto.
//
// No creamos carritos ni almacenamos información
// adicional en LocalStorage o SessionStorage.

export function useShareLink() {
    const location = useLocation();

    const {
        orderFormId,
        isLoading,
        isMutating,
    } = useCart();

    const [snapshot, setSnapshot] =
        useState<ShareSnapshot | null>(null);

    const [status, setStatus] =
        useState<ShareStatus>("idle");

    const [isWorking, setIsWorking] =
        useState(false);

    // Evitamos compartir un carrito cuya creación
    // o modificación todavía no ha sido confirmada.

    const disabled = isLoading || isMutating;

    const isOpen = snapshot !== null;

    const url = snapshot?.url ?? "";

    const hasCart = snapshot?.hasCart ?? false;

    const canNativeShare =
        snapshot !== null &&
        typeof navigator.share === "function" &&
        (
            typeof navigator.canShare !== "function" ||
            navigator.canShare({
                url: snapshot.url,
            })
        );

    function openShare(): void {
        if (disabled || isWorking) return;

        const shareUrl = createShareUrl({
            origin: window.location.origin,

            pathname: location.pathname,
            search: location.search,
            hash: location.hash,

            orderFormId,
        });

        setStatus("idle");

        setSnapshot({
            url: shareUrl,
            hasCart: orderFormId !== null,
        });
    }

    function closeShare(): void {
        setSnapshot(null);
        setStatus("idle");
    }

    // Devuelve false si el navegador no permite copiar.
    // El diálogo seleccionará el enlace para que pueda
    // copiarse manualmente mediante el teclado o el menú
    // contextual del dispositivo.

    async function copyLink(): Promise<boolean> {
        if (!snapshot || isWorking) return false;

        setIsWorking(true);

        try {
            await navigator.clipboard.writeText(
                snapshot.url,
            );

            setStatus("copied");

            return true;
        } catch {
            setStatus("manual-copy");

            return false;
        } finally {
            setIsWorking(false);
        }
    }

    // Utilizamos el mecanismo nativo del navegador.
    // Permite acceder a WhatsApp y otras aplicaciones
    // disponibles en el dispositivo del usuario.

    async function shareNative(): Promise<void> {
        if (
            !snapshot ||
            !canNativeShare ||
            isWorking
        ) {
            return;
        }

        setStatus("idle");
        setIsWorking(true);

        try {
            await navigator.share({
                title: "CartIntent — Compartir catálogo",
                url: snapshot.url,
            });

            setStatus("shared");
        } catch (error) {
            // Cancelar el diálogo nativo es una decisión
            // del usuario, no un error de la aplicación.
            //
            // Comprobamos el nombre de la excepción sin
            // depender de instanceof Error, porque puede
            // tratarse de una DOMException.

            if (
                typeof error === "object" &&
                error !== null &&
                "name" in error &&
                error.name === "AbortError"
            ) {
                return;
            }

            setStatus("error");
        } finally {
            setIsWorking(false);
        }
    }

    return {
        isOpen,
        isWorking,
        disabled,

        url,
        hasCart,
        status,
        canNativeShare,

        openShare,
        closeShare,
        copyLink,
        shareNative,
    };
}