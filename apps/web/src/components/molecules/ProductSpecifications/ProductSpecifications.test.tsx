import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { createProductDetail } from "../../../test/fixtures/product-detail.fixture";
import { ProductSpecifications } from "./ProductSpecifications";

afterEach(cleanup);

describe("ProductSpecifications", () => {
    it("renders the product description", () => {
        render(
            <ProductSpecifications product={createProductDetail()} />,
        );

        expect(screen.getByText("Descripcion de prueba."))
            .toBeVisible();
    });

    it("provides a fallback for an empty description", () => {
        render(
            <ProductSpecifications product={createProductDetail({
                description: null,
            })} />,
        );

        expect(screen.getByText("No hay descripción disponible."))
            .toBeVisible();
    });

    it("renders translated and dynamic characteristics", async () => {
        const user = userEvent.setup();

        render(
            <ProductSpecifications product={createProductDetail({
                specifications: {
                    origin: ["Nacional"],
                    custom_attribute: ["Valor"],
                },
            })} />,
        );

        await user.click(screen.getByText(
            "Características",
            { exact: true },
        ));

        expect(screen.getByText("Origen")).toBeVisible();
        expect(screen.getByText("Nacional")).toBeVisible();
        expect(screen.getByText("custom attribute")).toBeVisible();
        expect(screen.getByText("Valor")).toBeVisible();
    });

    it("handles missing brand and empty attributes", async () => {
        const user = userEvent.setup();

        render(
            <ProductSpecifications product={createProductDetail({
                brand: null,
                specifications: {
                    origin: [],
                },
            })} />,
        );

        await user.click(screen.getByText(
            "Características",
            { exact: true },
        ));

        expect(screen.getByText("Despensa")).toBeVisible();

        expect(screen.queryByText("Marca", {
            exact: true,
        })).not.toBeInTheDocument();

        expect(screen.queryByText("Origen"))
            .not.toBeInTheDocument();
    });
});
