import { Button } from "../../atoms/Button";
import { Spinner } from "../../atoms/Spinner";
import { Icon } from "../../atoms/Icon";

import styles from "./FeedbackMessage.module.css";

type FeedbackVariant =
    | "loading"
    | "empty"
    | "error"
    | "warning"
    | "success";

interface FeedbackMessageProps {
    variant: FeedbackVariant;
    title: string;
    description?: string;
    actionLabel?: string;
    onAction?: () => void;
}

// Componente reutilizable para comunicar estados.
// Las consultas y acciones pertenecen al consumidor.

export function FeedbackMessage({
    variant,
    title,
    description,
    actionLabel,
    onAction,
}: FeedbackMessageProps) {
    const isAlert =
        variant === "error" || variant === "warning";

    return (
        <div
            className={[
                styles.feedback,
                styles[variant],
            ].join(" ")}
        >
            <div
                role={isAlert ? "alert" : "status"}
                className={styles.content}
            >
                {variant === "loading" && (
                    <span aria-hidden="true">
                        <Spinner size="large" />
                    </span>
                )}

                {isAlert && (
                    <Icon name="warning" size={28} />
                )}

                {variant === "success" && (
                    <Icon name="check" size={28} />
                )}

                <strong className={styles.title}>
                    {title}
                </strong>

                {description && <p>{description}</p>}
            </div>

            {actionLabel && onAction && (
                <Button
                    variant="secondary"
                    onClick={onAction}
                >
                    {actionLabel}
                </Button>
            )}
        </div>
    );
}