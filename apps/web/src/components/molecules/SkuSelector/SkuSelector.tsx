import type {
    SkuSelection,
} from "../../../hooks/useSkuSelection";

import { Select } from "../../atoms/Select";

import styles from "./SkuSelector.module.css";

interface SkuSelectorProps {
    selection: SkuSelection;
}

// Presenta únicamente las dimensiones reales del producto.
// La resolución de combinaciones pertenece al hook.

export function SkuSelector({
    selection,
}: SkuSelectorProps) {
    if (selection.mode === "single") {
        return null;
    }

    return (
        <div className={styles.selector}>
            {selection.mode === "sku" ? (
                <Select
                    label="Variante"
                    value={selection.selectedSku?.id ?? ""}
                    onChange={(event) =>
                        selection.selectVariant(
                            event.currentTarget.value,
                        )
                    }
                >
                    <option value="" disabled>
                        Seleccionar variante
                    </option>

                    {selection.skus.map((sku) => (
                        <option
                            key={sku.id}
                            value={sku.id}
                            disabled={sku.stock === 0}
                        >
                            {sku.name}
                            {sku.reference
                                ? ` · ${sku.reference}`
                                : ""}
                            {sku.stock === 0
                                ? " · Agotado"
                                : ""}
                        </option>
                    ))}
                </Select>
            ) : (
                <>
                    {selection.colors.length > 0 && (
                        <fieldset>
                            <legend>
                                Color:{" "}
                                <strong>
                                    {selection.selectedColor ??
                                        "Seleccionar"}
                                </strong>
                            </legend>

                            <div className={styles.options}>
                                {selection.colors.map((option) => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        className={styles.swatch}
                                        aria-label={`Color ${option.value}`}
                                        aria-pressed={
                                            selection.selectedColor ===
                                            option.value
                                        }
                                        disabled={!option.available}
                                        onClick={() =>
                                            selection.selectColor(
                                                option.value,
                                            )
                                        }
                                    >
                                        {/^#[0-9a-f]{6}$/i.test(
                                            option.value,
                                        ) ? (
                                            <span
                                                className={styles.color}
                                                style={{
                                                    backgroundColor:
                                                        option.value,
                                                }}
                                                aria-hidden="true"
                                            />
                                        ) : option.value}
                                    </button>
                                ))}
                            </div>
                        </fieldset>
                    )}

                    {selection.sizes.length > 0 && (
                        <fieldset>
                            <legend>
                                Talla:{" "}
                                <strong>
                                    {selection.selectedSize ??
                                        "Seleccionar"}
                                </strong>
                            </legend>

                            <div className={styles.options}>
                                {selection.sizes.map((option) => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        className={styles.tile}
                                        aria-label={`Talla ${option.value}`}
                                        aria-pressed={
                                            selection.selectedSize ===
                                            option.value
                                        }
                                        disabled={!option.available}
                                        onClick={() =>
                                            selection.selectSize(
                                                option.value,
                                            )
                                        }
                                    >
                                        {option.value}
                                    </button>
                                ))}
                            </div>
                        </fieldset>
                    )}
                </>
            )}

            <p
                className={styles.status}
                role="status"
            >
                {selection.selectedSku
                    ? selection.selectedSku.stock > 0
                        ? "Variante disponible"
                        : "Variante agotada"
                    : "Selecciona las opciones del producto"}
            </p>
        </div>
    );
}