// creamos el servisor de express

import express from "express";
// los esquemas colocados en shared se comparten para back y front
import { healthSchema } from "@cart-intent/shared";

export const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
    const response = healthSchema.parse({
        status: "ok",
        service: "cart-intent-api",
    });

    res.status(200).json(response);
});