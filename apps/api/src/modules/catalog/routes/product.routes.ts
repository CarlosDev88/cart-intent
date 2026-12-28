import { Router } from "express";
import { productController } from "../controllers/product.controller.js";

export const productRouter = Router();

// Listado de productos con paginación.
productRouter.get("/", productController.getProducts);

// Detalle de un producto mediante su UUID.
productRouter.get("/:id", productController.getProductById);