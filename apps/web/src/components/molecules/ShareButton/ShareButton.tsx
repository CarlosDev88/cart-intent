import { useShareLink } from "../../../hooks/useShareLink";

import { Button } from "../../atoms/Button";
import { Icon } from "../../atoms/Icon";
import { ShareDialog } from "../ShareDialog";

import styles from "./ShareButton.module.css";

// Punto de entrada del módulo de compartir.
//
// Conecta el hook con el diálogo sin trasladar
// responsabilidades comerciales al toolbar.

export function ShareButton() {
    const {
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
    } = useShareLink();

    return (
        <>
            <Button
                variant="secondary"
                disabled={disabled || isWorking}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                className={styles.button}
                onClick={openShare}
            >
                <Icon name="share" size={18} />

                Compartir
            </Button>

            <ShareDialog
                isOpen={isOpen}
                isWorking={isWorking}
                url={url}
                hasCart={hasCart}
                status={status}
                canNativeShare={canNativeShare}
                onClose={closeShare}
                onCopy={copyLink}
                onNativeShare={shareNative}
            />
        </>
    );
}