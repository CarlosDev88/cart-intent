import type { ReactNode } from "react";

import styles from "./Icon.module.css";

const icons = {
    search: (
        <>
            <circle cx="11" cy="11" r="7" />
            <path d="m16 16 5 5" />
        </>
    ),

    cart: (
        <>
            <path d="M2 3h3l3 13h12l2-10H6" />
            <circle cx="9" cy="21" r="1" />
            <circle cx="19" cy="21" r="1" />
        </>
    ),

    close: (
        <path d="m6 6 12 12M18 6 6 18" />
    ),

    plus: (
        <path d="M12 5v14M5 12h14" />
    ),

    minus: (
        <path d="M5 12h14" />
    ),

    chevronLeft: (
        <path d="m15 18-6-6 6-6" />
    ),

    chevronRight: (
        <path d="m9 18 6-6-6-6" />
    ),

    chevronDown: (
        <path d="m6 9 6 6 6-6" />
    ),

    share: (
        <>
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="m9 10 6-4M9 14l6 4" />
        </>
    ),

    grid: (
        <>
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
        </>
    ),

    list: (
        <>
            <path d="M8 6h13M8 12h13M8 18h13" />
            <circle cx="4" cy="6" r="1" />
            <circle cx="4" cy="12" r="1" />
            <circle cx="4" cy="18" r="1" />
        </>
    ),

    filter: (
        <path d="M3 5h18l-7 8v6l-4-2v-4z" />
    ),

    check: (
        <path d="m5 12 5 5L19 8" />
    ),

    warning: (
        <>
            <path d="M12 3 2 21h20Z" />
            <path d="M12 9v5M12 17v1" />
        </>
    ),

    image: (
        <>
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8" cy="8" r="2" />
            <path d="m3 17 6-6 4 4 4-4 4 4" />
        </>
    ),

    trash: (
        <>
            <path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15" />
            <path d="M10 10v7M14 10v7" />
        </>
    ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof icons;

interface IconProps {
    name: IconName;
    size?: number;
    className?: string;
}

// Los iconos son decorativos.
// Los controles que los utilizan aportan el nombre accesible.

export function Icon({
    name,
    size = 20,
    className,
}: IconProps) {
    return (
        <svg
            className={[
                styles.icon,
                className,
            ].filter(Boolean).join(" ")}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
        >
            {icons[name]}
        </svg>
    );
}