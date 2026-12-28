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

import { usePriceRange } from "./usePriceRange";

afterEach(cleanup);

const range = {
    min: 500,
    max: 50000,
};

describe("usePriceRange", () => {
    it("initializes from the available price range", () => {
        const { result } = renderHook(
            () => usePriceRange(range),
        );

        expect(result.current.minimum).toBe("500");
        expect(result.current.maximum).toBe("50000");
    });

    it("initializes from selected prices", () => {
        const { result } = renderHook(
            () => usePriceRange(range, 1000, 10000),
        );

        expect(result.current.minimum).toBe("1000");
        expect(result.current.maximum).toBe("10000");
    });

    it("synchronizes the minimum slider", () => {
        const { result } = renderHook(
            () => usePriceRange(range),
        );

        act(() => {
            result.current.changeMinimumSlider(1000);
        });

        expect(result.current.minimum).toBe("1000");
    });

    it("synchronizes the maximum slider", () => {
        const { result } = renderHook(
            () => usePriceRange(range),
        );

        act(() => {
            result.current.changeMaximumSlider(20000);
        });

        expect(result.current.maximum).toBe("20000");
    });

    it("prevents sliders from crossing", () => {
        const { result } = renderHook(
            () => usePriceRange(range, 1000, 2000),
        );

        act(() => {
            result.current.changeMinimumSlider(3000);
        });

        expect(result.current.minimum).toBe("2000");
    });

    it("rejects invalid numeric input", () => {
        const { result } = renderHook(
            () => usePriceRange(range),
        );

        act(() => {
            result.current.setMinimum("-1");
        });

        expect(result.current.isValid).toBe(false);
    });

    it("rejects minimum greater than maximum", () => {
        const { result } = renderHook(
            () => usePriceRange(range, 1000, 2000),
        );

        act(() => {
            result.current.setMinimum("3000");
        });

        expect(result.current.isValid).toBe(false);
    });

    it("applies validated numeric prices", () => {
        const onApply = vi.fn();

        const { result } = renderHook(
            () => usePriceRange(range, 1000, 2000),
        );

        result.current.apply(onApply);

        expect(onApply).toHaveBeenCalledWith(1000, 2000);
    });

    it("does not apply invalid prices", () => {
        const onApply = vi.fn();

        const { result } = renderHook(
            () => usePriceRange(range),
        );

        act(() => {
            result.current.setMinimum("-1");
        });

        result.current.apply(onApply);

        expect(onApply).not.toHaveBeenCalled();
    });

    it("omits explicit filters at the full range boundaries", () => {
        const onApply = vi.fn();

        const { result } = renderHook(
            () => usePriceRange(range),
        );

        result.current.apply(onApply);

        expect(onApply).toHaveBeenCalledWith(
            undefined,
            undefined,
        );
    });

    it("preserves previously selected prices outside current bounds", () => {
        const { result } = renderHook(
            () => usePriceRange(range, 0, 60000),
        );

        expect(result.current.lowerBound).toBe(0);
        expect(result.current.upperBound).toBe(60000);
    });
});
