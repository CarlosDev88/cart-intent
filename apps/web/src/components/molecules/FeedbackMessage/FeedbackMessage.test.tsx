import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { FeedbackMessage } from "./FeedbackMessage";

afterEach(cleanup);

describe("FeedbackMessage", () => {
    it("announces the loading state", () => {
        render(
            <FeedbackMessage
                variant="loading"
                title="Cargando productos..."
            />,
        );

        expect(screen.getByRole("status"))
            .toHaveTextContent("Cargando productos...");
    });

    it("displays an empty state", () => {
        render(
            <FeedbackMessage
                variant="empty"
                title="No encontramos productos"
                description="Prueba otra búsqueda."
            />,
        );

        expect(screen.getByRole("status"))
            .toHaveTextContent("No encontramos productos");

        expect(screen.getByText("Prueba otra búsqueda."))
            .toBeInTheDocument();
    });

    it("announces errors using an alert", () => {
        render(
            <FeedbackMessage
                variant="error"
                title="No pudimos cargar el catálogo"
            />,
        );

        expect(screen.getByRole("alert"))
            .toHaveTextContent("No pudimos cargar el catálogo");
    });

    it("announces warning messages", () => {
        render(
            <FeedbackMessage
                variant="warning"
                title="Inventario insuficiente"
            />,
        );

        expect(screen.getByRole("alert"))
            .toHaveTextContent("Inventario insuficiente");
    });

    it("announces successful operations", () => {
        render(
            <FeedbackMessage
                variant="success"
                title="Producto agregado"
            />,
        );

        expect(screen.getByRole("status"))
            .toHaveTextContent("Producto agregado");
    });

    it("executes retry actions", async () => {
        const user = userEvent.setup();
        const onAction = vi.fn();

        render(
            <FeedbackMessage
                variant="error"
                title="Error de conexión"
                actionLabel="Reintentar"
                onAction={onAction}
            />,
        );

        await user.click(screen.getByRole("button", {
            name: "Reintentar",
        }));

        expect(onAction).toHaveBeenCalledTimes(1);
    });

    it("does not display an action without a callback", () => {
        render(
            <FeedbackMessage
                variant="empty"
                title="Sin resultados"
                actionLabel="Reintentar"
            />,
        );

        expect(screen.queryByRole("button"))
            .not.toBeInTheDocument();
    });
});
