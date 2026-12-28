import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Checkbox } from "./Checkbox";

afterEach(cleanup);

describe("Checkbox", () => {
    it("renders an accessible checkbox", () => {
        render(<Checkbox label="Color negro" />);

        expect(
            screen.getByRole("checkbox", { name: "Color negro" }),
        ).not.toBeChecked();
    });

    it("supports an initially selected value", () => {
        render(<Checkbox label="Color negro" defaultChecked />);

        expect(screen.getByRole("checkbox")).toBeChecked();
    });

    it("toggles selection and emits the change", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <Checkbox label="Color negro" onChange={onChange} />,
        );

        const checkbox = screen.getByRole("checkbox");

        await user.click(checkbox);

        expect(checkbox).toBeChecked();
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("supports keyboard selection", async () => {
        const user = userEvent.setup();

        render(<Checkbox label="Color negro" />);

        await user.tab();

        const checkbox = screen.getByRole("checkbox");

        expect(checkbox).toHaveFocus();

        await user.keyboard("[Space]");

        expect(checkbox).toBeChecked();
    });

    it("prevents changes when disabled", async () => {
        const user = userEvent.setup();

        render(<Checkbox label="Color negro" disabled />);

        const checkbox = screen.getByRole("checkbox");

        await user.click(checkbox);

        expect(checkbox).not.toBeChecked();
    });
});
