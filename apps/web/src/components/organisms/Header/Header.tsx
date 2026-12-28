import { BrandLogo } from "../../molecules/BrandLogo";
import { SearchBar } from "../../molecules/SearchBar";
import { DepartmentNavigation } from "../../molecules/DepartmentNavigation";

import { IconButton } from "../../atoms/IconButton";

import { useDepartments } from "../../../hooks/useDepartments";

import styles from "./Header.module.css";

// El Header centraliza la navegación principal.
//
// La búsqueda y el carrito se presentan deshabilitados
// hasta incorporar sus respectivos flujos funcionales.

function ignoreInteraction(): void {
    // Funcionalidad pendiente de integración.
}

export function Header() {
    const { departments } = useDepartments();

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
                    <IconButton
                        icon="cart"
                        label="Carrito"
                        variant="primary"
                        iconSize={24}
                        disabled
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