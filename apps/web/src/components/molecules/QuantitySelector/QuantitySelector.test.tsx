import { afterEach, describe, expect, it, vi } from "vitest";
import {
    cleanup,
    fireEvent,
    render,
    screen,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { QuantitySelector } from "./QuantitySelector";

afterEach(cleanup);

describe("QuantitySelector", () => {
    function createProps() {
        return {
            value: 1,
            onIncrement: vi.fn(),
            onDecrement: vi.fn(),
            onValueChange: vi.fn(),
        };
    }

    it("displays the current quantity", () => {
        render(<QuantitySelector {...createProps()} value={3} />);

        expect(
            screen.getByRole("spinbutton", { name: "Cantidad" }),
        ).toHaveValue(3);
    });

    it("executes the increment callback", async () => {
        const user = userEvent.setup();
        const props = createProps();

        render(<QuantitySelector {...props} />);

        await user.click(screen.getByRole("button", {
            name: "Aumentar cantidad",
        }));

        expect(props.onIncrement).toHaveBeenCalledTimes(1);
    });

    it("executes the decrement callback", async () => {
        const user = userEvent.setup();
        const props = createProps();

        render(<QuantitySelector {...props} value={2} />);

        await user.click(screen.getByRole("button", {
            name: "Disminuir cantidad",
        }));

        expect(props.onDecrement).toHaveBeenCalledTimes(1);
    });

    it("communicates manually entered quantities", () => {
        const props = createProps();

        render(<QuantitySelector {...props} />);

        fireEvent.change(screen.getByRole("spinbutton"), {
            target: { value: "5" },
        });

        expect(props.onValueChange)
            .toHaveBeenCalledWith("5");
    });

    it("prevents incrementing when restricted", async () => {
        const user = userEvent.setup();
        const props = createProps();

        render(
            <QuantitySelector
                {...props}
                canIncrement={false}
            />,
        );

        const button = screen.getByRole("button", {
            name: "Aumentar cantidad",
        });

        expect(button).toBeDisabled();

        await user.click(button);

        expect(props.onIncrement)
            .not.toHaveBeenCalled();
    });

    it("prevents decrementing when restricted", async () => {
        const user = userEvent.setup();
        const props = createProps();

        render(
            <QuantitySelector
                {...props}
                canDecrement={false}
            />,
        );

        const button = screen.getByRole("button", {
            name: "Disminuir cantidad",
        });

        expect(button).toBeDisabled();

        await user.click(button);

        expect(props.onDecrement)
            .not.toHaveBeenCalled();
    });

    it("supports keyboard interaction", async () => {
        const user = userEvent.setup();
        const props = createProps();

        render(<QuantitySelector {...props} />);

        await user.tab();

        expect(screen.getByRole("button", {
            name: "Disminuir cantidad",
        })).toHaveFocus();

        await user.keyboard("{Enter}");

        expect(props.onDecrement)
            .toHaveBeenCalledTimes(1);
    });

    it("disables all quantity controls during pending operations", () => {
        render(<QuantitySelector {...createProps()} disabled />);

        expect(screen.getByRole("spinbutton"))
            .toBeDisabled();

        expect(screen.getByRole("button", {
            name: "Aumentar cantidad",
        })).toBeDisabled();

        expect(screen.getByRole("button", {
            name: "Disminuir cantidad",
        })).toBeDisabled();
    });

    it("displays validation error messages accessibly", () => {
        render(
            <QuantitySelector
                {...createProps()}
                error="Cantidad inválida"
            />,
        );

        expect(screen.getByRole("alert"))
            .toHaveTextContent("Cantidad inválida");

        expect(screen.getByRole("spinbutton"))
            .toHaveAttribute("aria-invalid", "true");
    });

    it("supports readonly quantities", () => {
        render(
            <QuantitySelector
                value={3}
                onIncrement={vi.fn()}
                onDecrement={vi.fn()}
            />,
        );

        expect(screen.getByRole("spinbutton"))
            .toHaveAttribute("readonly");
    });
});
