import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { IconButton } from "./IconButton";

afterEach(cleanup);

describe("IconButton", () => {
    it("provides an accessible name for an icon action", () => {
        render(<IconButton icon="close" label="Cerrar carrito" />);

        expect(
            screen.getByRole("button", { name: "Cerrar carrito" }),
        ).toBeInTheDocument();
    });

    it("supports click interactions", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(
            <IconButton
                icon="plus"
                label="Agregar unidad"
                onClick={onClick}
            />,
        );

        await user.click(screen.getByRole("button"));

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("can be activated using only the keyboard", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(
            <IconButton
                icon="close"
                label="Cerrar"
                onClick={onClick}
            />,
        );

        await user.tab();

        expect(screen.getByRole("button")).toHaveFocus();

        await user.keyboard("{Enter}");

        expect(onClick).toHaveBeenCalledTimes(1);
    });
});
