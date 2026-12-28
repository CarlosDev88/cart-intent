import { Input } from "../../atoms/Input";
import { IconButton } from "../../atoms/IconButton";

import styles from "./SearchBar.module.css";

interface SearchBarProps {
    value: string;
    onValueChange: (value: string) => void;
    onSearch: (value: string) => void;
    onClear: () => void;
    disabled?: boolean;
}

// Formulario presentacional.
// La navegación, consulta y URL se gestionarán
// desde el organismo Header.

export function SearchBar({
    value,
    onValueChange,
    onSearch,
    onClear,
    disabled = false,
}: SearchBarProps) {
    return (
        <form
            role="search"
            className={styles.searchBar}
            onSubmit={(event) => {
                event.preventDefault();
                onSearch(value);
            }}
        >
            <div className={styles.inputWrapper}>
                <Input
                    label="Buscar productos"
                    hideLabel
                    type="search"
                    value={value}
                    placeholder="¿Qué estás buscando?"
                    autoComplete="off"
                    disabled={disabled}
                    onChange={(event) =>
                        onValueChange(event.target.value)
                    }
                    className={styles.input}
                />
            </div>

            {value && (
                <IconButton
                    icon="close"
                    label="Limpiar búsqueda"
                    variant="text"
                    disabled={disabled}
                    onClick={onClear}
                />
            )}

            <IconButton
                icon="search"
                label="Buscar"
                variant="text"
                type="submit"
                disabled={disabled}
            />
        </form>
    );
}