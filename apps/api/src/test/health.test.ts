import { describe, expect, it } from "vitest";
import request from "supertest";
import { healthSchema } from "@cart-intent/shared";
import { app } from "../app.js";

describe("GET /health", () => {
    it("returns HTTP 200 and the expected response", async () => {
        const response = await request(app).get("/health");

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            status: "ok",
            service: "cart-intent-api",
        });
    });

    it("complies with the shared response schema", async () => {
        const response = await request(app).get("/health");

        const result = healthSchema.safeParse(response.body);

        expect(result.success).toBe(true);
    });
});