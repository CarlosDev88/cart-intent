import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ProductDetail } from "@cart-intent/shared";

import {
    createProductDetail,
    createSku,
    createVariantProduct,
} from "../../../test/fixtures/product-detail.fixture";

import { useSkuSelection } from "../../../hooks/useSkuSelection";
import { SkuSelector } from "./SkuSelector";

afterEach(cleanup);

function Harness({ product }: { product: ProductDetail }) {
    return <SkuSelector selection={useSkuSelection(product)} />;
}

describe("SkuSelector", () => {
    it("does not render for a single SKU", () => {
        const { container } = render(
            <Harness product={createProductDetail()} />,
        );

        expect(container).toBeEmptyDOMElement();
    });

    it("renders real colors and sizes", () => {
        render(<Harness product={createVariantProduct()} />);

        expect(screen.getByRole("button", {
            name: "Color #245395",
        })).toBeInTheDocument();

        expect(screen.getByRole("button", {
            name: "Talla M",
        })).toBeInTheDocument();
    });

    it("selects a combination and reflects its active state", async () => {
        const user = userEvent.setup();

        render(<Harness product={createVariantProduct()} />);

        await user.click(screen.getByRole("button", {
            name: "Color #FF0000",
        }));

        await user.click(screen.getByRole("button", {
            name: "Talla M",
        }));

        expect(screen.getByRole("button", {
            name: "Talla M",
        })).toHaveAttribute("aria-pressed", "true");

        expect(screen.getByRole("status"))
            .toHaveTextContent("Variante disponible");
    });

    it("disables missing and sold out options", async () => {
        const user = userEvent.setup();

        render(<Harness product={createVariantProduct()} />);

        await user.click(screen.getByRole("button", {
            name: "Color #245395",
        }));

        expect(screen.getByRole("button", {
            name: "Talla M",
        })).toBeDisabled();

        expect(screen.getByRole("button", {
            name: "Talla L",
        })).toBeDisabled();
    });

    it("displays a direct selector for indistinguishable SKUs", async () => {
        const user = userEvent.setup();

        const product = createProductDetail({
            skus: [
                createSku(1, { stock: 0 }),
                createSku(2),
            ],
        });

        render(<Harness product={product} />);

        const selector = screen.getByRole("combobox", {
            name: "Variante",
        });

        expect(screen.getByRole("option", {
            name: /Variante 1/,
        })).toBeDisabled();

        await user.selectOptions(selector, product.skus[1]!.id);

        expect(selector).toHaveValue(product.skus[1]!.id);
    });
});
