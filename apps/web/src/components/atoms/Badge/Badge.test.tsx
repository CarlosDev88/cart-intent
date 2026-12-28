import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

import { Badge } from "./Badge";

afterEach(cleanup);

describe("Badge", () => {
    it("displays its textual content", () => {
        render(<Badge>Disponible</Badge>);

        expect(screen.getByText("Disponible")).toBeInTheDocument();
    });

    it.each([
        "neutral",
        "success",
        "warning",
        "error",
    ] as const)("supports the %s variant", (variant) => {
        render(<Badge variant={variant}>Estado</Badge>);

        expect(screen.getByText("Estado")).toBeInTheDocument();
    });
});
