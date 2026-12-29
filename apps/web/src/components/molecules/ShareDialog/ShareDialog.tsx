import {
    useEffect,
    useRef,
} from "react";

import type {
    ShareStatus,
} from "../../../hooks/useShareLink";

import { Button } from "../../atoms/Button";
import { Icon } from "../../atoms/Icon";
import { IconButton } from "../../atoms/IconButton";

import styles from "./ShareDialog.module.css";

interface ShareDialogProps {
    isOpen: boolean;
    isWorking: boolean;

    url: string;
    hasCart: boolean;

    status: ShareStatus;
    canNativeShare: boolean;

    onClose: () => void;
    onCopy: () => Promise<boolean>;
    onNativeShare: () => Promise<void>;
}

const statusMessages: Record<ShareStatus, string> = {
    idle: "",
    copied: "Enlace copiado.",
    "manual-copy":
        "Enlace seleccionado. Utiliza Ctrl+C o la opción Copiar.",
    shared: "Enlace compartido.",
    error:
        "No se pudo compartir el enlace. Puedes copiarlo.",
};

// Diálogo presentacional para compartir el catálogo.
//
// Utilizamos el diálogo nativo para gestionar el foco,
// la navegación por teclado y el bloqueo modal.
//
// El hook consumidor controla el enlace y las acciones
// de copia y compartición.

export function ShareDialog({
    isOpen,
    isWorking,

    url,
    hasCart,

    status,
    canNativeShare,

    onClose,
    onCopy,
    onNativeShare,
}: ShareDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog || !isOpen) return;

        const previousFocus = document.activeElement;

        const previousOverflow =
            document.body.style.overflow;

        if (!dialog.open) {
            dialog.showModal();
        }

        document.body.style.overflow = "hidden";

        inputRef.current?.focus();

        return () => {
            if (dialog.open) {
                dialog.close();
            }

            document.body.style.overflow =
                previousOverflow;

            if (
                previousFocus instanceof HTMLElement &&
                previousFocus.isConnected
            ) {
                previousFocus.focus();
            }
        };
    }, [isOpen]);

    async function handleCopy(): Promise<void> {
        const copied = await onCopy();

        // Si Clipboard API no está disponible,
        // facilitamos la copia manual del enlace.

        if (!copied && dialogRef.current?.open) {
            inputRef.current?.focus();
            inputRef.current?.select();
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className={styles.dialog}
            aria-labelledby="share-dialog-title"
            aria-describedby="share-dialog-description"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <div className={styles.header}>
                <h2
                    id="share-dialog-title"
                    className={styles.title}
                >
                    Compartir búsqueda
                </h2>

                <IconButton
                    icon="close"
                    label="Cerrar compartir"
                    variant="text"
                    onClick={onClose}
                />
            </div>

            <p
                id="share-dialog-description"
                className={styles.description}
            >
                Comparte el catálogo con los filtros,
                orden y página actuales.
            </p>

            <div className={styles.field}>
                <label htmlFor="share-url">
                    Enlace de la búsqueda
                </label>

                <input
                    ref={inputRef}
                    id="share-url"
                    type="url"
                    value={url}
                    readOnly
                    className={styles.url}
                />
            </div>

            {hasCart && (
                <p className={styles.notice}>
                    Este enlace incluye tu carrito.
                    Cualquier persona que lo abra podrá
                    consultar y modificar sus productos.
                </p>
            )}

            <div className={styles.actions}>
                <Button
                    fullWidth
                    disabled={isWorking}
                    onClick={() => {
                        void handleCopy();
                    }}
                >
                    Copiar enlace
                </Button>

                {canNativeShare && (
                    <Button
                        variant="secondary"
                        fullWidth
                        disabled={isWorking}
                        onClick={() => {
                            void onNativeShare();
                        }}
                    >
                        <Icon name="share" size={18} />

                        Compartir en otras apps
                    </Button>
                )}

                <Button
                    variant="secondary"
                    fullWidth
                    onClick={onClose}
                >
                    Cerrar
                </Button>
            </div>

            <p
                role="status"
                className={styles.status}
            >
                {statusMessages[status]}
            </p>
        </dialog>
    );
}