import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    productRepository,
    type ProductSortRecord,
} from "../repositories/product.repository.js";

import {
    productSortService,
    sortProductIds,
} from "../services/product-sort.service.js";

vi.mock("../repositories/product.repository.js", () => ({
    productRepository: {
        findSortValues: vi.fn(),
    },
}));

const records: ProductSortRecord[] = [
    {
        id: "a",
        name: "Zanahoria",
        skus: [
            { id: "sku-a", price: 1000, stock: 5 },
        ],
    },
    {
        id: "b",
        name: "Arroz",
        skus: [
            { id: "sku-b", price: 3000, stock: 5 },
        ],
    },
    {
        id: "c",
        name: "Leche",
        skus: [
            { id: "sku-c", price: 2000, stock: 5 },
        ],
    },
    {
        id: "d",
        name: "Producto sin precio",
        skus: [],
    },
];

const ids = ["c", "a", "d", "b"];

beforeEach(() => {
    vi.resetAllMocks();
});

describe("Product sorting", () => {

    it("preserves the original order by default", () => {
        expect(
            sortProductIds(ids, records, "default"),
        ).toEqual(ids);
    });

    it("sorts by ascending price", () => {
        expect(
            sortProductIds(ids, records, "price-asc"),
        ).toEqual(["a", "c", "b", "d"]);
    });

    it("sorts by descending price", () => {
        expect(
            sortProductIds(ids, records, "price-desc"),
        ).toEqual(["b", "c", "a", "d"]);
    });

    it("sorts by ascending name", () => {
        expect(
            sortProductIds(ids, records, "name-asc"),
        ).toEqual(["b", "c", "d", "a"]);
    });

    it("sorts by descending name", () => {
        expect(
            sortProductIds(ids, records, "name-desc"),
        ).toEqual(["a", "d", "c", "b"]);
    });

    it("supports natural numeric name ordering", () => {
        const products: ProductSortRecord[] = [
            { id: "a", name: "Producto 10", skus: [] },
            { id: "b", name: "Producto 2", skus: [] },
        ];

        expect(
            sortProductIds(
                ["a", "b"],
                products,
                "name-asc",
            ),
        ).toEqual(["b", "a"]);
    });

    it.each(["price-asc", "price-desc"] as const)(
        "places null prices last with %s",
        (sort) => {
            const result = sortProductIds(
                ids,
                records,
                sort,
            );

            expect(result.at(-1)).toBe("d");
        },
    );

    it("resolves equal prices using the product ID", () => {
        const products: ProductSortRecord[] = [
            {
                id: "b",
                name: "Product B",
                skus: [
                    { id: "sku-b", price: 1000, stock: 1 },
                ],
            },
            {
                id: "a",
                name: "Product A",
                skus: [
                    { id: "sku-a", price: 1000, stock: 1 },
                ],
            },
        ];

        expect(
            sortProductIds(
                ["b", "a"],
                products,
                "price-asc",
            ),
        ).toEqual(["a", "b"]);
    });

    it("resolves equal names using the product ID", () => {
        const products: ProductSortRecord[] = [
            { id: "b", name: "Arroz", skus: [] },
            { id: "a", name: "Arroz", skus: [] },
        ];

        expect(
            sortProductIds(
                ["b", "a"],
                products,
                "name-asc",
            ),
        ).toEqual(["a", "b"]);
    });

    it("uses the available SKU instead of a cheaper sold out SKU", () => {
        const products: ProductSortRecord[] = [
            {
                id: "a",
                name: "Product A",
                skus: [
                    { id: "a-1", price: 500, stock: 0 },
                    { id: "a-2", price: 4000, stock: 5 },
                ],
            },
            {
                id: "b",
                name: "Product B",
                skus: [
                    { id: "b-1", price: 2000, stock: 5 },
                ],
            },
        ];

        expect(
            sortProductIds(
                ["a", "b"],
                products,
                "price-asc",
            ),
        ).toEqual(["b", "a"]);
    });

    it("uses the price of the SKU matching active filters", () => {
        const products: ProductSortRecord[] = [
            {
                id: "a",
                name: "Product A",
                skus: [
                    { id: "a-1", price: 1000, stock: 5 },
                    { id: "a-2", price: 5000, stock: 5 },
                ],
            },
            {
                id: "b",
                name: "Product B",
                skus: [
                    { id: "b-1", price: 3000, stock: 5 },
                ],
            },
        ];

        const matchedSkuIds = new Map([
            ["a", ["a-2"]],
            ["b", ["b-1"]],
        ]);

        expect(
            sortProductIds(
                ["a", "b"],
                products,
                "price-asc",
                matchedSkuIds,
            ),
        ).toEqual(["b", "a"]);
    });

    it("places products without matching records last", () => {
        expect(
            sortProductIds(
                ["unknown", "a", "b"],
                records,
                "name-asc",
            ),
        ).toEqual(["b", "a", "unknown"]);
    });

    it("does not mutate the original identifiers", () => {
        const original = [...ids];

        sortProductIds(ids, records, "price-asc");

        expect(ids).toEqual(original);
    });

    it("supports empty product lists", () => {
        expect(
            sortProductIds([], [], "price-asc"),
        ).toEqual([]);
    });
});

describe("Product sort service", () => {

    it("does not query the repository for default sorting", async () => {
        expect(
            await productSortService.sort(ids),
        ).toEqual(ids);

        expect(
            productRepository.findSortValues,
        ).not.toHaveBeenCalled();
    });

    it("does not query the repository for empty lists", async () => {
        expect(
            await productSortService.sort([], "price-asc"),
        ).toEqual([]);

        expect(
            productRepository.findSortValues,
        ).not.toHaveBeenCalled();
    });

    it("does not query the repository for a single product", async () => {
        expect(
            await productSortService.sort(
                ["a"],
                "price-asc",
            ),
        ).toEqual(["a"]);

        expect(
            productRepository.findSortValues,
        ).not.toHaveBeenCalled();
    });

    it("loads sort values for explicit sorting", async () => {
        vi.mocked(
            productRepository.findSortValues,
        ).mockResolvedValue(records);

        expect(
            await productSortService.sort(
                ids,
                "price-asc",
            ),
        ).toEqual(["a", "c", "b", "d"]);

        expect(
            productRepository.findSortValues,
        ).toHaveBeenCalledExactlyOnceWith(ids);
    });
});
