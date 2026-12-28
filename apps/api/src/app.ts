// creamos el servisor de express

import express from "express";
// los esquemas colocados en shared se comparten para back y front
import { healthSchema } from "@cart-intent/shared";
import { productRouter } from "./modules/catalog/routes/product.routes.js";
import { errorHandler } from "./infrastructure/http/error.middleware.js";
import { searchRouter } from "./modules/search/routes/search.routes.js";
import { cartRouter } from "./modules/cart/routes/cart.routes.js";
import { recommendationRouter } from "./modules/recommendations/routes/recommendation.routes.js";

export const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
    const response = healthSchema.parse({
        status: "ok",
        service: "cart-intent-api",
    });

    res.status(200).json(response);
});

// Registramos los endpoints del catálogo.
app.use("/api/products", productRouter);

// busqueda de productos
app.use("/api/search", searchRouter);

// rutas del carrito
app.use("/api/cart", cartRouter);

// rutas de recomendaciones
app.use("/api/recommendations", recommendationRouter);

//rutas inexistentes.
app.use((_req, res) => {
    res.status(404).json({
        error: {
            code: "ROUTE_NOT_FOUND",
            message: "Route not found",
        },
    });
});



// El middleware de errores ojo se registra al final 
app.use(errorHandler);