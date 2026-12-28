import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";

import { Skeleton } from "./Skeleton";

afterEach(cleanup);

describe("Skeleton", () => {
    it("hides decorative placeholders from assistive technology", () => {
        const { container } = render(<Skeleton />);

        expect(container.firstElementChild)
            .toHaveAttribute("aria-hidden", "true");
    });

    it("supports configurable dimensions", () => {
        const { container } = render(
            <Skeleton width={120} height={40} />,
        );

        expect(container.firstElementChild)
            .toHaveStyle({
                width: "120px",
                height: "40px",
            });
    });
});
