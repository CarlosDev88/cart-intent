import { BrandLogo } from "../../molecules/BrandLogo";
import { SearchBar } from "../../molecules/SearchBar";
import { DepartmentNavigation } from "../../molecules/DepartmentNavigation";
import { CartButton } from "../../molecules/CartButton";

import { useDepartments } from "../../../hooks/useDepartments";
import { useCart } from "../../../hooks/useCart";

import styles from "./Header.module.css";

function ignoreInteraction(): void {
    // Buscador pendiente de integración.
}

export function Header() {
    const { departments } = useDepartments();

    const {
        orderForm,
        isOpen,
        openCart,
    } = useCart();

    return (
        <header className={styles.header}>
            <div className={`container ${styles.content}`}>
                <div className={styles.brand}>
                    <BrandLogo />
                </div>

                <div className={styles.search}>
                    <SearchBar
                        value=""
                        onValueChange={ignoreInteraction}
                        onSearch={ignoreInteraction}
                        onClear={ignoreInteraction}
                        disabled
                    />
                </div>

                <div className={styles.cart}>
                    <CartButton
                        totalQuantity={
                            orderForm?.totalQuantity ?? 0
                        }
                        isOpen={isOpen}
                        onClick={openCart}
                    />
                </div>
            </div>

            <div className={styles.navigation}>
                <div className="container">
                    <DepartmentNavigation
                        departments={departments}
                    />
                </div>
            </div>
        </header>
    );
}