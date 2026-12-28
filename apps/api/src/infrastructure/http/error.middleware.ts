import type { ErrorRequestHandler } from "express";

// Centraliza los errores inesperados del backend
// sin exponer detalles internos al frontend.
export const errorHandler: ErrorRequestHandler = (
    error: unknown,
    _req,
    res,
    next,
): void => {
    if (res.headersSent) {
        next(error);
        return;
    }

    if (
        typeof error === "object" &&
        error !== null &&
        "type" in error &&
        error.type === "entity.parse.failed"
    ) {
        res.status(400).json({
            error: {
                code: "INVALID_JSON",
                message: "Invalid JSON body",
            },
        });
        return;
    }

    console.error("Unhandled API error:", error);

    res.status(500).json({
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "An unexpected error occurred",
        },
    });
};