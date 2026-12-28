import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { NotFound } from "./NotFound";

describe("NotFound page", () => {
    it("displays the page not found message", () => {
        render(
            <MemoryRouter>
                <NotFound />
            </MemoryRouter>,
        );

        expect(
            screen.getByRole("heading", {
                name: "Página no encontrada",
            }),
        ).toBeInTheDocument();
    });

    it("provides a link back to the catalog", () => {
        render(
            <MemoryRouter>
                <NotFound />
            </MemoryRouter>,
        );

        expect(
            screen.getByRole("link", {
                name: "Volver al catálogo",
            }),
        ).toHaveAttribute("href", "/");
    });
});