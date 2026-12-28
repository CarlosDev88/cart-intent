import { afterEach, describe, expect, it, vi } from "vitest";
import {
    cleanup,
    fireEvent,
    render,
    screen,
} from "@testing-library/react";

import { RangeInput } from "./RangeInput";

afterEach(cleanup);

describe("RangeInput", () => {
    it("renders an accessible slider", () => {
        render(
            <RangeInput
                label="Precio mínimo"
                min={0}
                max={100}
                defaultValue={20}
            />,
        );

        expect(
            screen.getByRole("slider", { name: "Precio mínimo" }),
        ).toBeInTheDocument();
    });

    it("preserves configured limits and current value", () => {
        render(
            <RangeInput
                label="Precio máximo"
                min={1000}
                max={20000}
                step={100}
                defaultValue={5000}
            />,
        );

        const slider = screen.getByRole("slider");

        expect(slider).toHaveAttribute("min", "1000");
        expect(slider).toHaveAttribute("max", "20000");
        expect(slider).toHaveAttribute("step", "100");
        expect(slider).toHaveValue("5000");
    });

    it("emits range changes", () => {
        const onChange = vi.fn();

        render(
            <RangeInput
                label="Precio"
                min={0}
                max={100}
                defaultValue={20}
                onChange={onChange}
            />,
        );

        fireEvent.change(screen.getByRole("slider"), {
            target: { value: "50" },
        });

        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("supports disabled sliders", () => {
        render(<RangeInput label="Precio" disabled />);

        expect(screen.getByRole("slider")).toBeDisabled();
    });
});
