import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { BrandLogo } from "./BrandLogo";

afterEach(cleanup);

describe("BrandLogo", () => {
    it("renders the CartIntent brand", () => {
        render(
            <MemoryRouter>
                <BrandLogo />
            </MemoryRouter>,
        );

        expect(screen.getByText("CartIntent"))
            .toBeInTheDocument();
    });

    it("provides an accessible link to the homepage", () => {
        render(
            <MemoryRouter>
                <BrandLogo />
            </MemoryRouter>,
        );

        expect(
            screen.getByRole("link", {
                name: "CartIntent MARKET · DEMO, inicio",
            }),
        ).toHaveAttribute("href", "/");
    });
});

