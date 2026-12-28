import { Link } from "react-router-dom";

import styles from "./NotFound.module.css";

export function NotFound() {
    return (
        <section
            className={styles.page}
            aria-labelledby="not-found-title"
        >
            <span
                className={styles.code}
                aria-hidden="true"
            >
                404
            </span>

            <h1 id="not-found-title">
                Página no encontrada
            </h1>

            <p>
                La página que buscas no existe o ya no está disponible.
            </p>

            <Link to="/" className={styles.link}>
                Volver al catálogo
            </Link>
        </section>
    );
}