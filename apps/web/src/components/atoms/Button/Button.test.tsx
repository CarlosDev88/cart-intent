import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Button } from "./Button";

afterEach(cleanup);

describe("Button", () => {
    it("renders an accessible button", () => {
        render(<Button>Agregar al carrito</Button>);

        expect(
            screen.getByRole("button", { name: "Agregar al carrito" }),
        ).toBeInTheDocument();
    });

    it("uses button type by default", () => {
        render(<Button>Continuar</Button>);

        expect(screen.getByRole("button"))
            .toHaveAttribute("type", "button");
    });

    it("supports submit buttons", () => {
        render(<Button type="submit">Buscar</Button>);

        expect(screen.getByRole("button"))
            .toHaveAttribute("type", "submit");
    });

    it("executes the click callback", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(<Button onClick={onClick}>Agregar</Button>);

        await user.click(screen.getByRole("button"));

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("supports keyboard activation", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(<Button onClick={onClick}>Agregar</Button>);

        await user.tab();

        expect(screen.getByRole("button")).toHaveFocus();

        await user.keyboard("{Enter}");

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("does not invoke callbacks when disabled", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(<Button disabled onClick={onClick}>Agregar</Button>);

        const button = screen.getByRole("button");

        expect(button).toBeDisabled();

        await user.click(button);

        expect(onClick).not.toHaveBeenCalled();
    });
});
