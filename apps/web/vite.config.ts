import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
    allowedHosts: ["web"],

    // Redirige las solicitudes de la API al contenedor backend.
    // El navegador utiliza el mismo origen del frontend.

    proxy: {
      "/api": {
        target: "http://api:3000",
        changeOrigin: true,
      },
    },

    watch: {
      usePolling: true,
      interval: 300,
    },
  },
});