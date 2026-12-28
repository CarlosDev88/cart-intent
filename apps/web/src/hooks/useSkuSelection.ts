import { useState } from "react";

import type {
    ProductDetail,
    Sku,
} from "@cart-intent/shared";

type Dimension = "color" | "size";

const sizeOrder = [
    "XXXS", "XXS", "XS", "S", "M", "L",
    "XL", "XXL", "XXXL", "XXXXL",
];

const collator = new Intl.Collator("es", {
    numeric: true,
    sensitivity: "base",
});

// Recupera los valores reales de cada dimensión.

function getValues(
    sku: Sku,
    dimension: Dimension,
): string[] {
    return [...new Set(
        (sku.attributes[dimension] ?? [])
            .map((value) => value.trim())
            .filter(Boolean),
    )];
}

function matches(
    sku: Sku,
    color?: string,
    size?: string,
): boolean {
    return (
        (!color || getValues(sku, "color").includes(color)) &&
        (!size || getValues(sku, "size").includes(size))
    );
}

function compareSizes(first: string, second: string): number {
    const a = sizeOrder.indexOf(first.toUpperCase());
    const b = sizeOrder.indexOf(second.toUpperCase());

    if (a >= 0 && b >= 0) return a - b;
    if (a >= 0) return -1;
    if (b >= 0) return 1;

    return collator.compare(first, second);
}

// Resuelve las variantes disponibles y garantiza que
// una combinación seleccionada corresponda a un SKU real.
//
// Si los atributos no permiten distinguir los SKU,
// utilizamos un selector directo de variantes.

export function useSkuSelection(product: ProductDetail) {
    const { skus } = product;

    const colors = [...new Set(
        skus.flatMap((sku) => getValues(sku, "color")),
    )];

    const sizes = [...new Set(
        skus.flatMap((sku) => getValues(sku, "size")),
    )].sort(compareSizes);

    const dimensions: Dimension[] = [
        ...(colors.length ? ["color" as const] : []),
        ...(sizes.length ? ["size" as const] : []),
    ];

    const combinations = skus.map((sku) =>
        JSON.stringify(
            dimensions.map(
                (dimension) => getValues(sku, dimension),
            ),
        ),
    );

    const canResolveAttributes =
        dimensions.length > 0 &&
        skus.every((sku) =>
            dimensions.every(
                (dimension) =>
                    getValues(sku, dimension).length === 1,
            ),
        ) &&
        new Set(combinations).size === skus.length;

    const mode = skus.length <= 1
        ? "single"
        : canResolveAttributes
            ? "attributes"
            : "sku";

    const [color, setColor] = useState<string>();
    const [size, setSize] = useState<string>();
    const [variantId, setVariantId] = useState<string>();

    // Las dimensiones con un único valor se seleccionan
    // automáticamente para evitar interacciones innecesarias.

    const selectedColor =
        color ?? (colors.length === 1 ? colors[0] : undefined);

    const selectedSize =
        size ?? (sizes.length === 1 ? sizes[0] : undefined);

    const hasStock = (
        candidateColor?: string,
        candidateSize?: string,
    ) => skus.some((sku) =>
        sku.stock > 0 &&
        matches(sku, candidateColor, candidateSize),
    );

    function selectColor(value: string): void {
        if (!colors.includes(value) || !hasStock(value)) {
            return;
        }

        setColor(value);

        // Si la talla anterior no existe para el nuevo color,
        // eliminamos esa selección.

        if (!hasStock(value, selectedSize)) {
            setSize(undefined);
        }
    }

    function selectSize(value: string): void {
        if (
            !sizes.includes(value) ||
            !hasStock(selectedColor, value)
        ) {
            return;
        }

        setSize(value);
    }

    function selectVariant(id: string): void {
        if (skus.some(
            (sku) => sku.id === id && sku.stock > 0,
        )) {
            setVariantId(id);
        }
    }

    const complete =
        (!colors.length || Boolean(selectedColor)) &&
        (!sizes.length || Boolean(selectedSize));

    const selectedSku =
        mode === "single"
            ? skus[0]
            : mode === "sku"
                ? skus.find((sku) => sku.id === variantId)
                : complete
                    ? skus.find((sku) =>
                        matches(
                            sku,
                            selectedColor,
                            selectedSize,
                        ),
                    )
                    : undefined;

    // La vista previa permite mostrar imágenes y precio
    // mientras el usuario termina de seleccionar la variante.

    const previewSku = selectedSku ??
        (
            mode === "attributes"
                ? skus.find((sku) =>
                    sku.stock > 0 &&
                    matches(
                        sku,
                        selectedColor,
                        selectedSize,
                    ),
                )
                : undefined
        ) ??
        skus.find((sku) => sku.stock > 0) ??
        skus[0];

    return {
        mode,
        skus,

        colors: colors.map((value) => ({
            value,
            available: hasStock(value),
        })),

        sizes: sizes.map((value) => ({
            value,
            available: hasStock(selectedColor, value),
        })),

        selectedColor,
        selectedSize,
        selectedSku,
        previewSku,

        selectColor,
        selectSize,
        selectVariant,

        canAddToCart: Boolean(
            selectedSku && selectedSku.stock > 0,
        ),
    };
}

export type SkuSelection = ReturnType<typeof useSkuSelection>;