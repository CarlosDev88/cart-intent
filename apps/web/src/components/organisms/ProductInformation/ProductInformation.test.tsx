import { renderWithCartContext as render } from "../../../test/renderWithCartContext";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ProductDetail } from "@cart-intent/shared";

import {
    createProductDetail,
    createSku,
    createVariantProduct,
} from "../../../test/fixtures/product-detail.fixture";

import { useSkuSelection } from "../../../hooks/useSkuSelection";
import { ProductInformation } from "./ProductInformation";

afterEach(cleanup);

function Harness({ product }: { product: ProductDetail }) {
    return (
        <ProductInformation
            product={product}
            selection={useSkuSelection(product)}
        />
    );
}

describe("ProductInformation", () => {
    it("presents the name, brand, reference and price", () => {
        render(<Harness product={createProductDetail()} />);

        expect(screen.getByRole("heading", {
            name: "Arroz de prueba",
        })).toBeInTheDocument();

        expect(screen.getByText("Diana")).toBeInTheDocument();

        expect(screen.getByText("Referencia: REF-1"))
            .toBeInTheDocument();

        expect(screen.getByText(/2\.100/))
            .toBeInTheDocument();
    });

    it("displays a previous price only when discounted", () => {
        render(
            <Harness product={createProductDetail({
                skus: [createSku(1, { listPrice: 3000 })],
            })} />,
        );

        expect(screen.getByText(/3\.000/))
            .toBeInTheDocument();
    });

    it("does not repeat identical prices", () => {
        render(
            <Harness product={createProductDetail({
                skus: [createSku(1, { listPrice: 2100 })],
            })} />,
        );

        expect(screen.getAllByText(/2\.100/))
            .toHaveLength(1);
    });

    it("disables quantity and purchase for an unavailable SKU", () => {
        render(
            <Harness product={createProductDetail({
                skus: [createSku(1, { stock: 0 })],
            })} />,
        );

        expect(screen.getByRole("spinbutton", {
            name: "Cantidad",
        })).toBeDisabled();

        expect(screen.getByRole("button", {
            name: "Producto agotado",
        })).toBeDisabled();
    });

    it("limits increment and decrement to valid stock", async () => {
        const user = userEvent.setup();

        render(
            <Harness product={createProductDetail({
                skus: [createSku(1, { stock: 2 })],
            })} />,
        );

        const quantity = screen.getByRole("spinbutton", {
            name: "Cantidad",
        });

        const plus = screen.getByRole("button", {
            name: "Aumentar cantidad",
        });

        const minus = screen.getByRole("button", {
            name: "Disminuir cantidad",
        });

        expect(minus).toBeDisabled();

        await user.click(plus);

        expect(quantity).toHaveValue(2);
        expect(plus).toBeDisabled();

        await user.click(minus);

        expect(quantity).toHaveValue(1);
    });

    it("rejects a quantity exceeding stock", async () => {
        const user = userEvent.setup();

        render(
            <Harness product={createProductDetail({
                skus: [createSku(1, { stock: 2 })],
            })} />,
        );

        const input = screen.getByRole("spinbutton", {
            name: "Cantidad",
        });

        await user.clear(input);
        await user.type(input, "3");

        expect(screen.getByText(
            "Ingresa una cantidad entre 1 y 2",
        )).toBeInTheDocument();

        expect(screen.getByRole("button", {
            name: "Aumentar cantidad",
        })).toBeDisabled();
    });

    it("requires a variant before enabling quantity", async () => {
        const user = userEvent.setup();

        render(<Harness product={createVariantProduct()} />);

        expect(screen.getByRole("spinbutton", {
            name: "Cantidad",
        })).toBeDisabled();

        await user.click(screen.getByRole("button", {
            name: "Color #FF0000",
        }));

        await user.click(screen.getByRole("button", {
            name: "Talla M",
        }));

        expect(screen.getByRole("spinbutton", {
            name: "Cantidad",
        })).toBeEnabled();

        expect(screen.getByRole("button", {
            name: "Agregar al carrito",
        })).toBeEnabled();
    });
});
