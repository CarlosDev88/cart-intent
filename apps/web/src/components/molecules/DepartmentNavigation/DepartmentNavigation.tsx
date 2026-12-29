import { CartLink } from "../../atoms/CartLink";
import { useLocation } from "react-router-dom";

import type { FilterOption } from "@cart-intent/shared";

import {
    parseFilterParams,
    writeFilterParams,
} from "../../../utils/filterParams";

import styles from "./DepartmentNavigation.module.css";

interface DepartmentNavigationProps {
    departments: readonly FilterOption[];
}

// Seleccionamos los departamentos destacados del catálogo.
// Los valores corresponden a departamentos reales del backend.

const featuredDepartments = [
    {
        value: "supermercado",
        label: "Supermercado",
    },
    {
        value: "electrodomesticos",
        label: "Electro",
    },
    {
        value: "hogar-y-decoracion",
        label: "Hogar y decoración",
    },
] as const;

export function DepartmentNavigation({
    departments,
}: DepartmentNavigationProps) {
    const location = useLocation();

    const isCatalogPage =
        location.pathname === "/" ||
        location.pathname === "/s";

    const filters = parseFilterParams(
        new URLSearchParams(location.search),
    );

    const visibleDepartments = featuredDepartments.filter(
        (featured) =>
            departments.some(
                (department) =>
                    department.value === featured.value,
            ),
    );

    return (
        <nav
            className={styles.navigation}
            aria-label="Departamentos"
        >
            <ul className={styles.list}>
                {visibleDepartments.map((department) => {
                    const params = writeFilterParams({
                        dept: department.value,
                    });

                    const isActive =
                        isCatalogPage &&
                        filters.dept === department.value;

                    return (
                        <li key={department.value}>
                            <CartLink
                                to={`/?${params.toString()}`}
                                className={styles.link}
                                aria-current={
                                    isActive ? "page" : undefined
                                }
                            >
                                {department.label}
                            </CartLink>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
