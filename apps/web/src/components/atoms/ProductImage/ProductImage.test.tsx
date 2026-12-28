import { afterEach, describe, expect, it } from "vitest";
import {
    cleanup,
    fireEvent,
    render,
    screen,
} from "@testing-library/react";

import { ProductImage } from "./ProductImage";

afterEach(cleanup);

describe("ProductImage", () => {
    it("renders a product image with alternative text", () => {
        render(
            <ProductImage
                src="/product.jpg"
                alt="Arroz Diana"
            />,
        );

        expect(screen.getByRole("img", { name: "Arroz Diana" }))
            .toHaveAttribute("src", "/product.jpg");
    });

    it("uses lazy loading by default", () => {
        render(<ProductImage src="/product.jpg" alt="Arroz" />);

        expect(screen.getByRole("img"))
            .toHaveAttribute("loading", "lazy");
    });

    it("supports eager loading for a main product image", () => {
        render(
            <ProductImage
                src="/product.jpg"
                alt="Arroz"
                loading="eager"
            />,
        );

        expect(screen.getByRole("img"))
            .toHaveAttribute("loading", "eager");
    });

    it("displays a fallback when the image is missing", () => {
        render(<ProductImage src={null} alt="Arroz" />);

        expect(screen.getByText("Sin imagen disponible"))
            .toBeInTheDocument();
    });

    it("displays a fallback when image loading fails", () => {
        render(<ProductImage src="/invalid.jpg" alt="Arroz" />);

        fireEvent.error(screen.getByRole("img"));

        expect(screen.getByText("Sin imagen disponible"))
            .toBeInTheDocument();

        expect(screen.getByRole("img", { name: "Arroz" }))
            .toBeInTheDocument();
    });

    it("accepts a new image after a previous loading failure", () => {
        const { rerender } = render(
            <ProductImage src="/invalid.jpg" alt="Arroz" />,
        );

        fireEvent.error(screen.getByRole("img"));

        rerender(
            <ProductImage src="/valid.jpg" alt="Arroz" />,
        );

        expect(screen.getByRole("img"))
            .toHaveAttribute("src", "/valid.jpg");
    });
});
