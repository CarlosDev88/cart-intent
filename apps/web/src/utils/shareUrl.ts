import { writeOrderFormId } from "./cartParams";

interface ShareUrlInput {
    origin: string;

    pathname: string;
    search: string;
    hash?: string;

    orderFormId: string | null;
}

// Construye un enlace absoluto del catálogo.
//
// Conservamos todos los parámetros existentes,
// incluyendo aquellos que admiten múltiples valores.
//
// El identificador del carrito se normaliza mediante
// las utilidades compartidas de navegación.

export function createShareUrl({
    origin,
    pathname,
    search,
    hash = "",
    orderFormId,
}: ShareUrlInput): string {
    const url = new URL(origin);

    // Mail, archivos locales y otros protocolos
    // no representan enlaces web del catálogo.

    if (
        url.protocol !== "http:" &&
        url.protocol !== "https:"
    ) {
        throw new Error(
            "El enlace debe utilizar HTTP o HTTPS.",
        );
    }

    // El módulo de compartir solamente pertenece
    // al catálogo y los resultados de búsqueda.

    if (
        pathname !== "/" &&
        pathname !== "/s"
    ) {
        throw new Error(
            "Solo se pueden compartir páginas del catálogo.",
        );
    }

    const params = writeOrderFormId(
        new URLSearchParams(search),
        orderFormId,
    );

    url.pathname = pathname;
    url.search = params.toString();
    url.hash = hash;

    return url.href;
}