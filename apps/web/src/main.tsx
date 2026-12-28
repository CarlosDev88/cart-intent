import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";

import { queryClient } from "./queries/query-client";

import App from "./App";

import "./index.css";

const root = document.getElementById("root");

if (!root) {
  throw new Error("Application root element not found.");
}

// Providers globales compartidos por todas las vistas
// y los organismos que permanecen fuera de las rutas.

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);