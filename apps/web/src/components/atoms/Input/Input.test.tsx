import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Input } from "./Input";

afterEach(cleanup);

describe("Input", () => {
    it("associates the label with the input", () => {
        render(<Input label="Buscar productos" />);

        expect(
            screen.getByRole("textbox", { name: "Buscar productos" }),
        ).toBeInTheDocument();
    });

    it("preserves an accessible name with a visually hidden label", () => {
        render(<Input label="Buscar productos" hideLabel />);

        expect(
            screen.getByRole("textbox", { name: "Buscar productos" }),
        ).toBeInTheDocument();
    });

    it("accepts keyboard input", async () => {
        const user = userEvent.setup();

        render(<Input label="Buscar productos" />);

        const input = screen.getByRole("textbox");

        await user.type(input, "arroz");

        expect(input).toHaveValue("arroz");
    });

    it("displays validation errors accessibly", () => {
        render(
            <Input
                label="Cantidad"
                type="number"
                error="La cantidad no es válida"
            />,
        );

        const input = screen.getByRole("spinbutton");

        expect(input).toHaveAttribute("aria-invalid", "true");

        expect(screen.getByRole("alert"))
            .toHaveTextContent("La cantidad no es válida");

        expect(input)
            .toHaveAccessibleDescription("La cantidad no es válida");
    });

    it("supports disabled inputs", () => {
        render(<Input label="Cantidad" disabled />);

        expect(screen.getByRole("textbox")).toBeDisabled();
    });
});
