import { vi } from "vitest";

import type {
    CartContextValue,
} from "../../contexts/cart.context";

export function createCartContext(
    overrides: Partial<CartContextValue> = {},
): CartContextValue {
    return {
        orderFormId: null,
        orderForm: undefined,

        isOpen: false,
        isLoading: false,
        isMutating: false,
        hasLoadError: false,

        error: null,

        openCart: vi.fn(),
        closeCart: vi.fn(),
        clearError: vi.fn(),
        refreshCart: vi.fn(),

        addItem: vi.fn().mockResolvedValue(true),
        setQuantity: vi.fn().mockResolvedValue(true),

        ...overrides,
    };
}
