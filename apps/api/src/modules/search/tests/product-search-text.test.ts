import { describe, expect, it } from "vitest";

import {
    buildProductSearchText,
} from "../services/product-search-text.js";

// Verificamos que el texto utilizado para generar embeddings
// contenga información relevante del producto y sus variantes,
// evitando vectorizar únicamente el nombre.
//
// También comprobamos que el texto sea consistente para evitar
// regenerar embeddings cuando el contenido no ha cambiado.

const product = {
    id: "550e8400-e29b-41d4-a716-446655440000",
    name: "Camiseta deportiva",
    description: "Camiseta cómoda para entrenamiento",
    brand: {
        name: "Marca deportiva",
    },
    category: {
        name: "Ropa deportiva",
    },
    specifications: {
        Material: ["Algodón"],
    },
    skus: [
        {
            attributes: {
                color: ["#FF0000"],
                size: ["M"],
            },
        },
    ],
};

describe("Product search text", () => {
    it("includes the product name", () => {
        const text = buildProductSearchText(product);

        expect(text).toContain("Camiseta deportiva");
    });

    it("includes the product description", () => {
        const text = buildProductSearchText(product);

        expect(text).toContain(
            "Camiseta cómoda para entrenamiento",
        );
    });

    it("includes the brand and category", () => {
        const text = buildProductSearchText(product);

        expect(text).toContain("Marca deportiva");
        expect(text).toContain("Ropa deportiva");
    });

    it("includes product specifications", () => {
        const text = buildProductSearchText(product);

        expect(text).toContain("Material");
        expect(text).toContain("Algodón");
    });

    it("includes SKU attributes", () => {
        const text = buildProductSearchText(product);

        expect(text).toContain("#FF0000");

        expect(
            text.toLowerCase(),
        ).toContain("talla");
    });

    it("enriches hexadecimal colors with their semantic names", () => {
        const text = buildProductSearchText(product);

        expect(
            text.toLowerCase(),
        ).toContain("rojo");

        expect(text).toContain("#FF0000");
    });

    it("includes attributes from multiple SKUs", () => {
        const text = buildProductSearchText({
            ...product,
            skus: [
                {
                    attributes: {
                        color: ["#FF0000"],
                        size: ["M"],
                    },
                },
                {
                    attributes: {
                        color: ["#0000FF"],
                        size: ["L"],
                    },
                },
            ],
        });

        expect(text.toLowerCase()).toContain("rojo");
        expect(text.toLowerCase()).toContain("azul");
        expect(text).toContain("#FF0000");
        expect(text).toContain("#0000FF");
    });

    it("supports products without SKU attributes", () => {
        const text = buildProductSearchText({
            ...product,
            skus: [],
        });

        expect(text).toContain(product.name);
        expect(text).toContain(product.description);
    });

    it("generates consistent text for identical products", () => {
        expect(
            buildProductSearchText(product),
        ).toBe(
            buildProductSearchText(
                structuredClone(product),
            ),
        );
    });

    it("generates different text when the product changes", () => {
        const original = buildProductSearchText(product);

        const updated = buildProductSearchText({
            ...product,
            description: "Camiseta para ciclismo",
        });

        expect(updated).not.toBe(original);
    });

    it("does not modify the original product", () => {
        const original = structuredClone(product);

        buildProductSearchText(product);

        expect(product).toEqual(original);
    });
});