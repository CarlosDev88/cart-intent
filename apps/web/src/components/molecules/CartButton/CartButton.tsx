import { Button } from "../../atoms/Button";
import { Icon } from "../../atoms/Icon";

import styles from "./CartButton.module.css";

interface CartButtonProps {
    totalQuantity: number;
    isOpen: boolean;
    onClick: () => void;
}

// Presenta el acceso al carrito y el contador
// total de unidades del OrderForm.

export function CartButton({
    totalQuantity,
    isOpen,
    onClick,
}: CartButtonProps) {
    return (
        <Button
            variant="primary"
            className={styles.button}
            aria-label={`Carrito, ${totalQuantity} unidades`}
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            onClick={onClick}
            id="cart-trigger"
        >
            <Icon
                name="cart"
                size={24}
            />

            <span
                className={styles.count}
                aria-hidden="true"
            >
                {totalQuantity}
            </span>
        </Button>
    );
}