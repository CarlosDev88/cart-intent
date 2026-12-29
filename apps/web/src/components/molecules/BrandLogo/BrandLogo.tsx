import { CartLink } from "../../atoms/CartLink";


import styles from "./BrandLogo.module.css";

export function BrandLogo() {
    return (
        <CartLink
            to="/"
            className={styles.brand}
        >
            <span className={styles.name}>
                CartIntent
            </span>

            <span className={styles.subtitle}>
                MARKET · DEMO
            </span>
        </CartLink>
    );
}
