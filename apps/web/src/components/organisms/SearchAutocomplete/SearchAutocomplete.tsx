import {
    useState,
    useEffect,
    useRef,
} from "react";

import { useCart } from "../../../hooks/useCart";

import {
    useSearchAutocomplete,
} from "../../../hooks/useSearchAutocomplete";

import {
    createSearchPath,
    normalizeSearchTerm,
} from "../../../utils/searchParams";

import { SearchBar } from "../../molecules/SearchBar";
import { ProductCard } from "../../molecules/ProductCard";
import { Button } from "../../atoms/Button";

import styles from "./SearchAutocomplete.module.css";

interface SearchAutocompleteProps {
    query: string;
    onSearch: (value: string) => void;
    onClear: () => void;
}

// Presenta resultados rápidos del motor de búsqueda.
//
// Reutiliza las tarjetas del catálogo y sus acciones
// comerciales, sin mantener un carrito independiente.

export function SearchAutocomplete({
    query,
    onSearch,
    onClear,
}: SearchAutocompleteProps) {
    const containerRef = useRef<HTMLDivElement>(null);

    const [value, setValue] = useState(query);
    const [isOpen, setIsOpen] = useState(false);

    const {
        orderFormId,
        isOpen: isCartOpen,
    } = useCart();

    const {
        products,
        total,
        isLoading,
        isError,
        isActive,
    } = useSearchAutocomplete(
        value,
        isOpen && !isCartOpen,
    );

    function closeAutocomplete(): void {
        setIsOpen(false);
    }

    // Cerramos el panel cuando el usuario interactúa
    // con cualquier elemento externo.

    useEffect(() => {
        if (!isOpen) return;

        function handleOutsideClick(
            event: PointerEvent,
        ): void {
            if (
                event.target instanceof Node &&
                !containerRef.current?.contains(event.target)
            ) {
                setIsOpen(false);
            }
        }

        document.addEventListener(
            "pointerdown",
            handleOutsideClick,
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutsideClick,
            );
        };
    }, [isOpen]);

    function handleSearch(
        nextValue: string,
    ): void {
        const normalized =
            normalizeSearchTerm(nextValue);

        setValue(normalized);
        closeAutocomplete();

        onSearch(normalized);
    }

    function handleClear(): void {
        setValue("");
        closeAutocomplete();

        onClear();
    }

    const returnTo = createSearchPath(
        value,
        orderFormId,
    );

    return (
        <div
            ref={containerRef}
            className={styles.container}
            onFocus={(event) => {
                if (
                    event.target instanceof HTMLInputElement
                ) {
                    setIsOpen(true);
                }
            }}
            onBlur={(event) => {
                if (
                    event.relatedTarget instanceof Node &&
                    !event.currentTarget.contains(
                        event.relatedTarget,
                    )
                ) {
                    closeAutocomplete();
                }
            }}
            onClick={(event) => {
                if (
                    event.target instanceof HTMLInputElement
                ) {
                    setIsOpen(true);
                }
            }}
            onKeyDown={(event) => {
                if (
                    event.key === "Escape" &&
                    isOpen
                ) {
                    event.preventDefault();
                    event.stopPropagation();

                    containerRef.current
                        ?.querySelector<HTMLInputElement>(
                            'input[type="search"]',
                        )
                        ?.focus();

                    closeAutocomplete();
                }
            }}
        >
            <SearchBar
                value={value}
                onValueChange={(nextValue) => {
                    setValue(nextValue.slice(0, 200));
                    setIsOpen(true);
                }}
                onSearch={handleSearch}
                onClear={handleClear}
            />

            {isActive && (
                <section
                    className={styles.panel}
                    aria-label="Resultados rápidos de búsqueda"
                    aria-busy={isLoading}
                >
                    {isLoading ? (
                        <p
                            className={styles.feedback}
                            role="status"
                        >
                            Buscando productos...
                        </p>
                    ) : isError ? (
                        <p
                            className={styles.feedback}
                            role="status"
                        >
                            No pudimos cargar los resultados rápidos.
                        </p>
                    ) : products.length === 0 ? (
                        <p
                            className={styles.feedback}
                            role="status"
                        >
                            No encontramos productos.
                        </p>
                    ) : (
                        <>
                            <ul
                                className={styles.products}
                                aria-label="Productos encontrados"
                            >
                                {products.map((product) => (
                                    <li key={product.id}>
                                        <ProductCard
                                            product={product}
                                            compact
                                            returnTo={returnTo}
                                            onDismiss={closeAutocomplete}
                                        />
                                    </li>
                                ))}
                            </ul>

                            <div className={styles.footer}>
                                <Button
                                    variant="secondary"
                                    fullWidth
                                    onClick={() => {
                                        handleSearch(value);
                                    }}
                                >
                                    Ver todos los {total} productos
                                </Button>
                            </div>
                        </>
                    )}
                </section>
            )}
        </div>
    );
}