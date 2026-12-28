import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { createSku } from "../../../test/fixtures/product-detail.fixture";
import { ProductGallery } from "./ProductGallery";

afterEach(cleanup);

describe("ProductGallery", () => {
    const images = createSku().images;

    it("renders the first product image", () => {
        render(
            <ProductGallery images={images} productName="Arroz" />,
        );

        expect(screen.getByRole("img", {
            name: "Arroz",
        })).toHaveAttribute("src", images[0]!.url);
    });

    it("switches the main image using thumbnails", async () => {
        const user = userEvent.setup();

        render(
            <ProductGallery images={images} productName="Arroz" />,
        );

        await user.click(screen.getByRole("button", {
            name: "Mostrar imagen 2",
        }));

        expect(screen.getByRole("img", {
            name: "Arroz",
        })).toHaveAttribute("src", images[1]!.url);

        expect(screen.getByRole("button", {
            name: "Mostrar imagen 2",
        })).toHaveAttribute("aria-pressed", "true");
    });

    it("enables and disables zoom", async () => {
        const user = userEvent.setup();

        render(
            <ProductGallery images={images} productName="Arroz" />,
        );

        const zoom = screen.getByRole("button", {
            name: "Ampliar imagen",
        });

        await user.click(zoom);
        expect(zoom).toHaveAttribute("aria-pressed", "true");

        await user.click(zoom);
        expect(zoom).toHaveAttribute("aria-pressed", "false");
    });

    it("resets zoom when the image changes", async () => {
        const user = userEvent.setup();

        render(
            <ProductGallery images={images} productName="Arroz" />,
        );

        await user.click(screen.getByRole("button", {
            name: "Ampliar imagen",
        }));

        await user.click(screen.getByRole("button", {
            name: "Mostrar imagen 2",
        }));

        expect(screen.getByRole("button", {
            name: "Ampliar imagen",
        })).toHaveAttribute("aria-pressed", "false");
    });

    it("shows a fallback without images", () => {
        render(
            <ProductGallery images={[]} productName="Arroz" />,
        );

        expect(screen.getByText("Sin imagen disponible"))
            .toBeInTheDocument();

        expect(screen.queryByRole("button", {
            name: "Ampliar imagen",
        })).not.toBeInTheDocument();
    });
});
