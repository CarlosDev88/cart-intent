import { useState } from "react";

import { filterQuerySchema } from "@cart-intent/shared";

interface PriceRange {
    min: number;
    max: number;
}

// Sincroniza los controles deslizantes y los campos numéricos.
// Valida los precios utilizando el contrato compartido.

export function usePriceRange(
    range: PriceRange,
    selectedMin?: number,
    selectedMax?: number,
) {
    // Conservamos los valores seleccionados aunque el rango
    // disponible cambie al aplicar otros filtros.

    const lowerBound = Math.min(
        range.min,
        selectedMin ?? range.min,
        selectedMax ?? range.min,
    );

    const upperBound = Math.max(
        range.max,
        selectedMin ?? range.max,
        selectedMax ?? range.max,
    );

    const [minimum, setMinimum] = useState(
        String(selectedMin ?? lowerBound),
    );

    const [maximum, setMaximum] = useState(
        String(selectedMax ?? upperBound),
    );

    const validation = filterQuerySchema.safeParse({
        min: minimum,
        max: maximum,
    });

    // Limitamos los valores visuales de los sliders
    // incluso mientras el usuario edita campos inválidos.

    function clamp(value: string, fallback: number): number {
        const number = /^\d+$/.test(value)
            ? Number(value)
            : fallback;

        return Math.min(
            upperBound,
            Math.max(lowerBound, number),
        );
    }

    const sliderMin = clamp(minimum, lowerBound);
    const sliderMax = clamp(maximum, upperBound);

    function changeMinimumSlider(value: number): void {
        setMinimum(
            String(Math.min(value, sliderMax)),
        );
    }

    function changeMaximumSlider(value: number): void {
        setMaximum(
            String(Math.max(value, sliderMin)),
        );
    }

    const distance = upperBound - lowerBound;

    const startPercent = distance > 0
        ? ((sliderMin - lowerBound) / distance) * 100
        : 0;

    const endPercent = distance > 0
        ? ((sliderMax - lowerBound) / distance) * 100
        : 100;

    // Devuelve los precios validados al componente consumidor.
    // Si coinciden con los límites disponibles, no son necesarios
    // como filtros explícitos.

    function apply(
        onApply: (
            min: number | undefined,
            max: number | undefined,
        ) => void,
    ): void {
        if (!validation.success) return;

        const { min, max } = validation.data;

        onApply(
            min === range.min ? undefined : min,
            max === range.max ? undefined : max,
        );
    }

    return {
        lowerBound,
        upperBound,
        minimum,
        maximum,
        sliderMin,
        sliderMax,
        startPercent,
        endPercent,
        setMinimum,
        setMaximum,
        changeMinimumSlider,
        changeMaximumSlider,
        isValid: validation.success,
        apply,
    };
}