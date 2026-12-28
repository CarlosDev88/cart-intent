import { Link } from "react-router-dom";

import styles from "./BrandLogo.module.css";

export function BrandLogo() {
    return (
        <Link
            to="/"
            className={styles.brand}
            aria-label="CartIntent MARKET · DEMO, inicio"
        >
            <span className={styles.name}>
                CartIntent
            </span>

            <span className={styles.subtitle}>
                MARKET · DEMO
            </span>
        </Link>
    );
}