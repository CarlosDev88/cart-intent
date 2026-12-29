import { BrandLogo } from "../../molecules/BrandLogo";
import { DepartmentNavigation } from "../../molecules/DepartmentNavigation";
import { CartButton } from "../../molecules/CartButton";

import {
    SearchAutocomplete,
} from "../SearchAutocomplete";

import { useDepartments } from "../../../hooks/useDepartments";
import { useCart } from "../../../hooks/useCart";
import { useCatalogSearch } from "../../../hooks/useCatalogSearch";

import styles from "./Header.module.css";

export function Header() {
    const { departments } = useDepartments();

    const {
        orderForm,
        isOpen,
        openCart,
    } = useCart();

    const {
        query,
        searchKey,
        submitSearch,
        clearSearch,
    } = useCatalogSearch();

    return (
        <header className={styles.header}>
            <div className={`container ${styles.content}`}>
                <div className={styles.brand}>
                    <BrandLogo />
                </div>

                <div className={styles.search}>
                    <SearchAutocomplete
                        key={searchKey}
                        query={query}
                        onSearch={submitSearch}
                        onClear={clearSearch}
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