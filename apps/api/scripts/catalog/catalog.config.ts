export const catalogConfig = {
    pageSize: 25,
    requestDelayMs: 1000,
    requestTimeoutMs: 15000,

    sources: [
        {
            name: "D1",
            baseUrl: "https://www.d1.com.co",
            targetProducts: 150,

            departments: [
                { id: 1, name: "Despensa", limit: 35 },
                { id: 2, name: "Lácteos y huevos", limit: 20 },
                { id: 3, name: "Bebidas", limit: 15 },
                { id: 4, name: "Carnes y pescados", limit: 20 },
                { id: 5, name: "Panadería", limit: 10 },
                { id: 6, name: "Hogar", limit: 15 },
                { id: 8, name: "Carnes frías", limit: 10 },
                { id: 9, name: "Frutas y verduras", limit: 15 },
                { id: 12, name: "Cuidado personal", limit: 10 },
            ],
        },
        {
            name: "JUMBO",
            baseUrl: "https://www.jumbocolombia.com",
            targetProducts: 350,

            departments: [
                { id: 2000001, name: "Supermercado", limit: 120 },
                { id: 2000350, name: "Ropa y accesorios", limit: 80 },
                { id: 47, name: "Tecnología", limit: 50 },
                { id: 1000030, name: "Hogar", limit: 35 },
                { id: 1, name: "Electrodomésticos", limit: 25 },
                { id: 116, name: "Deportes", limit: 20 },
                { id: 2000720, name: "Mascotas", limit: 20 },
            ],
        },
    ],
} as const;
