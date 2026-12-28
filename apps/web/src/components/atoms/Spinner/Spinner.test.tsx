import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

import { Spinner } from "./Spinner";

afterEach(cleanup);

describe("Spinner", () => {
    it("announces the default loading state", () => {
        render(<Spinner />);

        expect(screen.getByRole("status"))
            .toHaveTextContent("Cargando...");
    });

    it("supports custom loading messages", () => {
        render(<Spinner label="Cargando productos..." />);

        expect(screen.getByRole("status"))
            .toHaveTextContent("Cargando productos...");
    });

    it.each([
        "small",
        "medium",
        "large",
    ] as const)("supports the %s size", (size) => {
        render(<Spinner size={size} />);

        expect(screen.getByRole("status")).toBeInTheDocument();
    });
});
