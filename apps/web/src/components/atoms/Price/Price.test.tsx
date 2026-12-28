import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

import { Price } from "./Price";

afterEach(cleanup);

describe("Price", () => {
    it("formats prices in Colombian pesos", () => {
        render(<Price value={22890} />);

        expect(screen.getByText(/\$\s*22\.890/))
            .toBeInTheDocument();
    });

    it("supports zero prices", () => {
        render(<Price value={0} />);

        expect(screen.getByText(/\$\s*0/))
            .toBeInTheDocument();
    });

    it("handles unavailable prices", () => {
        render(<Price value={null} />);

        expect(screen.getByText("Precio no disponible"))
            .toBeInTheDocument();
    });

    it("preserves large commercial values", () => {
        render(<Price value={1699900} variant="large" />);

        expect(screen.getByText(/\$\s*1\.699\.900/))
            .toBeInTheDocument();
    });
});
