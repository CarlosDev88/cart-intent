import { Router } from "express";

import { cartController } from "../controllers/cart.controller.js";

export const cartRouter = Router();

// Crea un nuevo carrito.
cartRouter.post("/", cartController.create);

// Recupera un carrito existente mediante su identificador.
cartRouter.get("/:orderFormId", cartController.getById);

// Agrega, modifica o elimina un SKU mediante su cantidad.
cartRouter.patch(
    "/:orderFormId/items/:skuId",
    cartController.setItemQuantity,
);