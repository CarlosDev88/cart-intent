import type { ReactNode } from "react";

import { Header } from "../../components/organisms/Header";
import { Footer } from "../../components/organisms/Footer";

import styles from "./MainLayout.module.css";

interface MainLayoutProps {
    children: ReactNode;
}

// Proporciona una estructura compartida para todas
// las páginas, manteniendo la navegación y el pie
// de página fuera del enrutador de vistas.

export function MainLayout({
    children,
}: MainLayoutProps) {
    return (
        <div className={styles.layout}>
            <Header />

            <main
                id="main-content"
                className={`container app-main ${styles.main}`}
            >
                {children}
            </main>

            <Footer />
        </div>
    );
}