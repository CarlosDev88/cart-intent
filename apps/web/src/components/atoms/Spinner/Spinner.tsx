import styles from "./Spinner.module.css";

interface SpinnerProps {
    label?: string;
    size?: "small" | "medium" | "large";
    className?: string;
}

// Indicador accesible de operaciones en curso.

export function Spinner({
    label = "Cargando...",
    size = "medium",
    className,
}: SpinnerProps) {
    return (
        <span
            role="status"
            className={[
                styles.container,
                className,
            ].filter(Boolean).join(" ")}
        >
            <span
                aria-hidden="true"
                className={[
                    styles.spinner,
                    styles[size],
                ].join(" ")}
            />

            <span className="visually-hidden">
                {label}
            </span>
        </span>
    );
}