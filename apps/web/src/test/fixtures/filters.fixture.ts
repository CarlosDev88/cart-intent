import type {
    FilterOption,
    FilterResponse,
} from "@cart-intent/shared";

export const brandOption: FilterOption = {
    value: "diana",
    label: "Diana",
    quantity: 10,
    selected: false,
};

export const filterFixtures: FilterResponse = [
    {
        key: "dept",
        label: "Departamento",
        type: "category",
        values: [
            {
                value: "mercado",
                label: "Mercado",
                quantity: 80,
                selected: false,
                parentValue: null,
                depth: 0,
            },
        ],
    },
    {
        key: "brand",
        label: "Marca",
        type: "checkbox",
        values: [brandOption],
    },
    {
        key: "color",
        label: "Color",
        type: "checkbox",
        values: [
            {
                value: "#000000",
                label: "Negro",
                quantity: 15,
                selected: false,
            },
        ],
    },
    {
        key: "price",
        label: "Precio",
        type: "range",
        range: {
            min: 500,
            max: 50000,
        },
    },
];
