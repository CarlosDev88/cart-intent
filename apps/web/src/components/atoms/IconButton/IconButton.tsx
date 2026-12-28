import type { ButtonHTMLAttributes } from "react";

import { Button } from "../Button";
import { Icon, type IconName } from "../Icon";

import styles from "./IconButton.module.css";

interface IconButtonProps extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    "children" | "aria-label"
> {
    icon: IconName;
    label: string;
    variant?: "primary" | "secondary" | "text";
    iconSize?: number;
}

// Reutiliza el átomo Button y exige una etiqueta
// accesible para las acciones representadas por iconos.

export function IconButton({
    icon,
    label,
    variant = "secondary",
    iconSize = 20,
    className,
    ...props
}: IconButtonProps) {
    return (
        <Button
            {...props}
            variant={variant}
            aria-label={label}
            className={[
                styles.iconButton,
                className,
            ].filter(Boolean).join(" ")}
        >
            <Icon name={icon} size={iconSize} />
        </Button>
    );
}