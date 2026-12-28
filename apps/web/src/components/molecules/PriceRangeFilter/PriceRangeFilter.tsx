import { RangeInput } from "../../atoms/RangeInput";
import { Input } from "../../atoms/Input";
import { Button } from "../../atoms/Button";

import { usePriceRange } from "../../../hooks/usePriceRange";
import { formatCurrency } from "../../../utils/formatCurrency";

import styles from "./PriceRangeFilter.module.css";

interface PriceRangeFilterProps {
    range: {
        min: number;
        max: number;
    };
    selectedMin?: number;
    selectedMax?: number;
    onApply: (
        min: number | undefined,
        max: number | undefined,
    ) => void;
}

// Presenta un rango de precios con dos sliders y campos
// numéricos sincronizados mediante el hook usePriceRange.

export function PriceRangeFilter({
    range,
    selectedMin,
    selectedMax,
    onApply,
}: PriceRangeFilterProps) {
    const {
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
        isValid,
        apply,
    } = usePriceRange(
        range,
        selectedMin,
        selectedMax,
    );

    return (
        <div className={styles.filter}>
            <div className={styles.slider}>
                <div
                    className={styles.track}
                    aria-hidden="true"
                >
                    <span
                        className={styles.activeTrack}
                        style={{
                            left: `${startPercent}%`,
                            width: `${Math.max(
                                0,
                                endPercent - startPercent,
                            )}%`,
                        }}
                    />
                </div>

                <RangeInput
                    label="Precio mínimo"
                    hideLabel
                    min={lowerBound}
                    max={upperBound}
                    step={1}
                    value={sliderMin}
                    className={styles.sliderInput}
                    onChange={(event) =>
                        changeMinimumSlider(
                            Number(event.target.value),
                        )
                    }
                />

                <RangeInput
                    label="Precio máximo"
                    hideLabel
                    min={lowerBound}
                    max={upperBound}
                    step={1}
                    value={sliderMax}
                    className={styles.sliderInput}
                    onChange={(event) =>
                        changeMaximumSlider(
                            Number(event.target.value),
                        )
                    }
                />
            </div>

            <div className={styles.limits}>
                <span>
                    {formatCurrency(lowerBound)}
                </span>

                <span>
                    {formatCurrency(upperBound)}
                </span>
            </div>

            <div className={styles.fields}>
                <Input
                    label="Desde ($)"
                    type="number"
                    min={0}
                    step={1}
                    value={minimum}
                    onChange={(event) =>
                        setMinimum(event.target.value)
                    }
                />

                <Input
                    label="Hasta ($)"
                    type="number"
                    min={0}
                    step={1}
                    value={maximum}
                    onChange={(event) =>
                        setMaximum(event.target.value)
                    }
                />
            </div>

            {!isValid && (
                <p className={styles.error} role="alert">
                    Ingresa un rango de precios válido.
                </p>
            )}

            <Button
                variant="secondary"
                fullWidth
                disabled={!isValid}
                onClick={() => apply(onApply)}
            >
                Aplicar precio
            </Button>
        </div>
    );
}