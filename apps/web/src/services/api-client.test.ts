import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import { healthSchema } from "@cart-intent/shared";

import { apiClient, ApiError } from "./api-client";

const fetchMock = vi.fn<typeof fetch>();

const validResponse = {
    status: "ok",
    service: "cart-intent-api",
};

function jsonResponse(
    payload: unknown,
    status = 200,
): Response {
    return new Response(JSON.stringify(payload), {
        status,
        headers: {
            "Content-Type": "application/json",
        },
    });
}

describe("API client", () => {
    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal("fetch", fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("executes GET requests using the API prefix", async () => {
        fetchMock.mockResolvedValue(
            jsonResponse(validResponse),
        );

        const result = await apiClient.get(
            "/test",
            healthSchema,
        );

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/test",
            expect.objectContaining({
                method: "GET",
            }),
        );

        expect(result).toEqual(validResponse);
    });

    it("serializes POST request bodies", async () => {
        fetchMock.mockResolvedValue(
            jsonResponse(validResponse, 201),
        );

        await apiClient.post(
            "/test",
            healthSchema,
            { quantity: 1 },
        );

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/test",
            expect.objectContaining({
                method: "POST",
                body: '{"quantity":1}',
            }),
        );
    });

    it("supports POST requests without a body", async () => {
        fetchMock.mockResolvedValue(
            jsonResponse(validResponse, 201),
        );

        await apiClient.post("/test", healthSchema);

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/test",
            expect.objectContaining({
                method: "POST",
                body: undefined,
            }),
        );
    });

    it("serializes PATCH request bodies", async () => {
        fetchMock.mockResolvedValue(
            jsonResponse(validResponse),
        );

        await apiClient.patch(
            "/test",
            healthSchema,
            { quantity: 3 },
        );

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/test",
            expect.objectContaining({
                method: "PATCH",
                body: '{"quantity":3}',
            }),
        );
    });

    it("sets the required JSON headers", async () => {
        fetchMock.mockResolvedValue(
            jsonResponse(validResponse),
        );

        await apiClient.patch(
            "/test",
            healthSchema,
            { quantity: 1 },
        );

        const options = fetchMock.mock.calls[0]?.[1];
        const headers = new Headers(options?.headers);

        expect(headers.get("Accept"))
            .toBe("application/json");

        expect(headers.get("Content-Type"))
            .toBe("application/json");
    });

    it("validates successful responses with shared Zod schemas", async () => {
        fetchMock.mockResolvedValue(
            jsonResponse({
                status: "invalid",
                service: "cart-intent-api",
            }),
        );

        await expect(
            apiClient.get("/test", healthSchema),
        ).rejects.toThrow();
    });

    it("preserves backend validation messages", async () => {
        fetchMock.mockResolvedValue(
            jsonResponse({
                error: {
                    code: "INVALID_QUANTITY",
                    message: "Cantidad inválida",
                },
            }, 400),
        );

        await expect(
            apiClient.patch(
                "/test",
                healthSchema,
                { quantity: -1 },
            ),
        ).rejects.toMatchObject({
            name: "ApiError",
            status: 400,
            code: "INVALID_QUANTITY",
            message: "Cantidad inválida",
        });
    });

    it("creates controlled errors for server failures", async () => {
        fetchMock.mockResolvedValue(
            jsonResponse({}, 500),
        );

        await expect(
            apiClient.get("/test", healthSchema),
        ).rejects.toBeInstanceOf(ApiError);
    });

    it("handles non-JSON error responses", async () => {
        fetchMock.mockResolvedValue(
            new Response("Service unavailable", {
                status: 503,
            }),
        );

        await expect(
            apiClient.get("/test", healthSchema),
        ).rejects.toMatchObject({
            status: 503,
            code: "HTTP_ERROR",
        });
    });

    it("propagates network errors", async () => {
        fetchMock.mockRejectedValue(
            new TypeError("Network error"),
        );

        await expect(
            apiClient.get("/test", healthSchema),
        ).rejects.toThrow("Network error");
    });

    it("forwards the cancellation signal to fetch", async () => {
        const controller = new AbortController();

        fetchMock.mockResolvedValue(
            jsonResponse(validResponse),
        );

        await apiClient.get(
            "/test",
            healthSchema,
            controller.signal,
        );

        expect(fetchMock).toHaveBeenCalledWith(
            "/api/test",
            expect.objectContaining({
                signal: controller.signal,
            }),
        );
    });

    it("propagates request cancellation", async () => {
        const controller = new AbortController();

        controller.abort();

        fetchMock.mockRejectedValue(
            new DOMException(
                "Request aborted",
                "AbortError",
            ),
        );

        await expect(
            apiClient.get(
                "/test",
                healthSchema,
                controller.signal,
            ),
        ).rejects.toMatchObject({
            name: "AbortError",
        });
    });
});