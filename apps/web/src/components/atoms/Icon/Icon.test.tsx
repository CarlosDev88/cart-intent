import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";

import { Icon } from "./Icon";

afterEach(cleanup);

describe("Icon", () => {
    it("renders decorative SVG icons", () => {
        const { container } = render(<Icon name="search" />);

        expect(container.querySelector("svg"))
            .toBeInTheDocument();
    });

    it("hides decorative icons from assistive technology", () => {
        const { container } = render(<Icon name="cart" />);

        expect(container.querySelector("svg"))
            .toHaveAttribute("aria-hidden", "true");
    });

    it("supports custom icon dimensions", () => {
        const { container } = render(
            <Icon name="close" size={32} />,
        );

        const icon = container.querySelector("svg");

        expect(icon).toHaveAttribute("width", "32");
        expect(icon).toHaveAttribute("height", "32");
    });
});
