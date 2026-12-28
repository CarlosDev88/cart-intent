// Contrato compatible con los esquemas Zod compartidos.
// Evita que el cliente HTTP dependa de esquemas concretos.

interface ResponseSchema<T> {
    parse(data: unknown): T;
}

// Error controlado que conserva el código, mensaje
// y estado HTTP devueltos por el backend.

export class ApiError extends Error {
    readonly status: number;
    readonly code: string;

    constructor(
        message: string,
        status: number,
        code: string,
    ) {
        super(message);

        this.name = "ApiError";
        this.status = status;
        this.code = code;
    }
}

// Identificamos la estructura de los errores de la API
// sin utilizar any ni conversiones de tipos inseguras.

function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function createApiError(
    status: number,
    payload: unknown,
): ApiError {
    const fallback = "No se pudo completar la solicitud.";

    if (isRecord(payload) && isRecord(payload.error)) {
        const { message, code } = payload.error;

        return new ApiError(
            typeof message === "string" ? message : fallback,
            status,
            typeof code === "string" ? code : "HTTP_ERROR",
        );
    }

    return new ApiError(
        fallback,
        status,
        "HTTP_ERROR",
    );
}

// Todas las solicitudes pasan por esta función.
// Signal permite que React Query cancele peticiones antiguas.

async function request<T>(
    path: string,
    schema: ResponseSchema<T>,
    options: RequestInit = {},
): Promise<T> {
    const headers = new Headers(options.headers);

    headers.set("Accept", "application/json");

    if (options.body !== undefined) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`/api${path}`, {
        ...options,
        headers,
    });

    // Conservamos el tipo unknown hasta validar la respuesta.

    const payload: unknown = await response
        .json()
        .catch(() => null);

    if (!response.ok) {
        throw createApiError(
            response.status,
            payload,
        );
    }

    return schema.parse(payload);
}

// Métodos que utilizarán los servicios de cada dominio.

export const apiClient = {
    get<T>(
        path: string,
        schema: ResponseSchema<T>,
        signal?: AbortSignal,
    ): Promise<T> {
        return request(path, schema, {
            method: "GET",
            signal,
        });
    },

    post<T>(
        path: string,
        schema: ResponseSchema<T>,
        body?: unknown,
        signal?: AbortSignal,
    ): Promise<T> {
        return request(path, schema, {
            method: "POST",
            body: body === undefined
                ? undefined
                : JSON.stringify(body),
            signal,
        });
    },

    patch<T>(
        path: string,
        schema: ResponseSchema<T>,
        body: unknown,
        signal?: AbortSignal,
    ): Promise<T> {
        return request(path, schema, {
            method: "PATCH",
            body: JSON.stringify(body),
            signal,
        });
    },
};