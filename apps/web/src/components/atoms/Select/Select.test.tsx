import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Select } from "./Select";

afterEach(cleanup);

describe("Select", () => {
    it("provides a labeled selection control", () => {
        render(
            <Select label="Ordenar productos">
                <option value="relevance">Relevancia</option>
            </Select>,
        );

        expect(
            screen.getByRole("combobox", { name: "Ordenar productos" }),
        ).toBeInTheDocument();
    });

    it("emits a change when an option is selected", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <Select label="Ordenar productos" onChange={onChange}>
                <option value="relevance">Relevancia</option>
                <option value="price">Precio</option>
            </Select>,
        );

        const select = screen.getByRole("combobox");

        await user.selectOptions(select, "price");

        expect(select).toHaveValue("price");
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("supports disabled selection controls", () => {
        render(
            <Select label="Opciones" disabled>
                <option value="test">Opción</option>
            </Select>,
        );

        expect(screen.getByRole("combobox")).toBeDisabled();
    });
});
