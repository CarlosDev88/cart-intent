import styles from "./Footer.module.css";

// Pie de página compartido por todas las vistas.
// Identifica al autor y enlaza su perfil profesional.

export function Footer() {
    return (
        <footer className={styles.footer}>
            <div className={`container ${styles.content}`}>
                <span className={styles.copyright}>
                    © 2026 Carlos Rueda. Todos los derechos reservados.
                </span>

                <a
                    href="https://www.linkedin.com/in/carlos-rueda-calier"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.link}
                    aria-label="LinkedIn de Carlos Rueda (abre en una nueva pestaña)"
                >
                    LinkedIn
                </a>
            </div>
        </footer>
    );
}