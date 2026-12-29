import type { ReactNode } from "react";

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    act,
    cleanup,
    renderHook,
} from "@testing-library/react";

import {
    MemoryRouter,
    useNavigate,
} from "react-router-dom";

import {
    CartContext,
    type CartContextValue,
} from "../contexts/cart.context";

import {
    createCartContext,
} from "../test/fixtures/cart-context.fixture";

import { useShareLink } from "./useShareLink";

const orderFormId =
    "11111111-1111-4111-8111-111111111111";

const defaultPath =
    "/?dept=supermercado&page=2&view=list";

type BrowserCapability =
    | "clipboard"
    | "share"
    | "canShare";

const originalDescriptors = new Map<
    BrowserCapability,
    PropertyDescriptor | undefined
>();

function mockCapability(
    name: BrowserCapability,
    value: unknown,
): void {
    if (!originalDescriptors.has(name)) {
        originalDescriptors.set(
            name,
            Object.getOwnPropertyDescriptor(navigator, name),
        );
    }

    Object.defineProperty(navigator, name, {
        configurable: true,
        writable: true,
        value,
    });
}

afterEach(() => {
    cleanup();

    for (const [name, descriptor] of originalDescriptors) {
        if (descriptor) {
            Object.defineProperty(
                navigator,
                name,
                descriptor,
            );
        } else {
            Reflect.deleteProperty(navigator, name);
        }
    }

    originalDescriptors.clear();
    vi.restoreAllMocks();
});

function setup(
    overrides: Partial<CartContextValue> = {},
    path = defaultPath,
) {
    const context = createCartContext({
        orderFormId: null,
        isLoading: false,
        isMutating: false,
        ...overrides,
    });

    function Wrapper({
        children,
    }: {
        children: ReactNode;
    }) {
        return (
            <MemoryRouter initialEntries={[path]}>
                <CartContext.Provider value={context}>
                    {children}
                </CartContext.Provider>
            </MemoryRouter>
        );
    }

    return renderHook(
        () => ({
            share: useShareLink(),
            navigate: useNavigate(),
        }),
        {
            wrapper: Wrapper,
        },
    );
}

describe("useShareLink", () => {
    it("starts with the dialog closed", () => {
        const { result } = setup();

        expect(result.current.share.isOpen).toBe(false);
        expect(result.current.share.url).toBe("");
        expect(result.current.share.status).toBe("idle");
        expect(result.current.share.isWorking).toBe(false);
    });

    it("captures the current catalog URL without creating a cart", () => {
        const { result } = setup();

        act(() => {
            result.current.share.openShare();
        });

        expect(result.current.share.isOpen).toBe(true);
        expect(result.current.share.hasCart).toBe(false);

        const url = new URL(result.current.share.url);

        expect(url.origin).toBe(window.location.origin);
        expect(url.searchParams.get("dept")).toBe("supermercado");
        expect(url.searchParams.get("page")).toBe("2");
        expect(url.searchParams.get("view")).toBe("list");
        expect(url.searchParams.has("orderFormId")).toBe(false);
    });

    it("preserves an existing cart identifier regardless of its contents", () => {
        const { result } = setup({
            orderFormId,
        });

        act(() => {
            result.current.share.openShare();
        });

        expect(result.current.share.hasCart).toBe(true);

        const url = new URL(result.current.share.url);

        expect(
            url.searchParams.get("orderFormId"),
        ).toBe(orderFormId);
    });

    it.each([
        { isLoading: true },
        { isMutating: true },
    ])("prevents sharing while the cart is busy: %o", (state) => {
        const { result } = setup(state);

        expect(result.current.share.disabled).toBe(true);

        act(() => {
            result.current.share.openShare();
        });

        expect(result.current.share.isOpen).toBe(false);
    });

    it("keeps the captured URL stable until the dialog is reopened", async () => {
        const { result } = setup();

        act(() => {
            result.current.share.openShare();
        });

        const originalUrl = result.current.share.url;

        await act(async () => {
            await result.current.navigate("/?page=5&view=grid");
        });

        expect(result.current.share.url).toBe(originalUrl);

        act(() => {
            result.current.share.closeShare();
        });

        expect(result.current.share.isOpen).toBe(false);
        expect(result.current.share.status).toBe("idle");

        act(() => {
            result.current.share.openShare();
        });

        const url = new URL(result.current.share.url);

        expect(url.searchParams.get("page")).toBe("5");
        expect(url.searchParams.get("view")).toBe("grid");
    });

    it("copies the complete URL to the clipboard", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);

        mockCapability("clipboard", {
            writeText,
        });

        const { result } = setup({ orderFormId });

        act(() => {
            result.current.share.openShare();
        });

        await act(async () => {
            expect(
                await result.current.share.copyLink(),
            ).toBe(true);
        });

        expect(writeText).toHaveBeenCalledExactlyOnceWith(
            result.current.share.url,
        );

        expect(result.current.share.status).toBe("copied");
        expect(result.current.share.isWorking).toBe(false);
    });

    it("provides manual copying when clipboard access fails", async () => {
        mockCapability("clipboard", {
            writeText: vi.fn().mockRejectedValue(
                new Error("Clipboard denied"),
            ),
        });

        const { result } = setup();

        act(() => {
            result.current.share.openShare();
        });

        await act(async () => {
            expect(
                await result.current.share.copyLink(),
            ).toBe(false);
        });

        expect(result.current.share.status).toBe("manual-copy");
        expect(result.current.share.isWorking).toBe(false);
    });

    it("provides manual copying when the clipboard API is unavailable", async () => {
        mockCapability("clipboard", undefined);

        const { result } = setup();

        act(() => {
            result.current.share.openShare();
        });

        await act(async () => {
            expect(
                await result.current.share.copyLink(),
            ).toBe(false);
        });

        expect(result.current.share.status).toBe("manual-copy");
    });

    it("detects when native sharing is unavailable", () => {
        mockCapability("share", undefined);

        const { result } = setup();

        act(() => {
            result.current.share.openShare();
        });

        expect(result.current.share.canNativeShare).toBe(false);
    });

    it("disables native sharing when the browser rejects the payload", () => {
        mockCapability("share", vi.fn());
        mockCapability("canShare", vi.fn().mockReturnValue(false));

        const { result } = setup();

        act(() => {
            result.current.share.openShare();
        });

        expect(result.current.share.canNativeShare).toBe(false);
    });

    it("shares the captured URL using the native browser API", async () => {
        const share = vi.fn().mockResolvedValue(undefined);

        mockCapability("share", share);
        mockCapability("canShare", vi.fn().mockReturnValue(true));

        const { result } = setup({ orderFormId });

        act(() => {
            result.current.share.openShare();
        });

        expect(result.current.share.canNativeShare).toBe(true);

        await act(async () => {
            await result.current.share.shareNative();
        });

        expect(share).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({
                url: result.current.share.url,
            }),
        );

        expect(result.current.share.status).toBe("shared");
        expect(result.current.share.isWorking).toBe(false);
    });

    it("does not report an error when the user cancels native sharing", async () => {
        const error = new DOMException(
            "Sharing cancelled",
            "AbortError",
        );

        mockCapability(
            "share",
            vi.fn().mockRejectedValue(error),
        );

        mockCapability("canShare", vi.fn().mockReturnValue(true));

        const { result } = setup();

        act(() => {
            result.current.share.openShare();
        });

        await act(async () => {
            await result.current.share.shareNative();
        });

        expect(result.current.share.status).toBe("idle");
        expect(result.current.share.isOpen).toBe(true);
        expect(result.current.share.isWorking).toBe(false);
    });

    it("reports native sharing failures without removing the URL", async () => {
        mockCapability(
            "share",
            vi.fn().mockRejectedValue(
                new Error("Sharing failed"),
            ),
        );

        mockCapability("canShare", vi.fn().mockReturnValue(true));

        const { result } = setup();

        act(() => {
            result.current.share.openShare();
        });

        const originalUrl = result.current.share.url;

        await act(async () => {
            await result.current.share.shareNative();
        });

        expect(result.current.share.status).toBe("error");
        expect(result.current.share.url).toBe(originalUrl);
        expect(result.current.share.isOpen).toBe(true);
        expect(result.current.share.isWorking).toBe(false);
    });
});
