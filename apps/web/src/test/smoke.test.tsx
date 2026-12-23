import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { healthSchema } from "@cart-intent/shared";

describe("Frontend infrastructure", () => {
    it("renders a React component", () => {
        render(<h1>CartIntent</h1>);

        expect(
            screen.getByRole("heading", { name: "CartIntent" }),
        ).toBeInTheDocument();
    });

    it("validates a shared schema", () => {
        const result = healthSchema.safeParse({
            status: "ok",
            service: "cart-intent-api",
        });

        expect(result.success).toBe(true);
    });
});