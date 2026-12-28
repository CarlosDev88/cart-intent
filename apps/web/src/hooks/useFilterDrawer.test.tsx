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

import { useFilterDrawer } from "./useFilterDrawer";

afterEach(cleanup);

describe("useFilterDrawer", () => {
    it("starts closed", () => {
        const { result } = renderHook(
            () => useFilterDrawer(),
        );

        expect(result.current.isOpen).toBe(false);
    });

    it("opens with the applied filters", () => {
        const { result } = renderHook(
            () => useFilterDrawer(),
        );

        act(() => {
            result.current.open({ dept: "mercado" });
        });

        expect(result.current.isOpen).toBe(true);

        expect(result.current.draftFilters).toEqual({
            dept: "mercado",
        });
    });

    it("updates the temporary selection", () => {
        const { result } = renderHook(
            () => useFilterDrawer(),
        );

        act(() => {
            result.current.updateDraft({ brand: ["diana"] });
        });

        expect(result.current.draftFilters.brand).toEqual([
            "diana",
        ]);
    });

    it("discards temporary changes when reopened", () => {
        const { result } = renderHook(
            () => useFilterDrawer(),
        );

        act(() => {
            result.current.open({});
            result.current.updateDraft({ dept: "mercado" });
            result.current.close();
            result.current.open({});
        });

        expect(result.current.draftFilters).toEqual({});
    });

    it("applies the selection and closes the drawer", () => {
        const onApply = vi.fn().mockReturnValue(true);

        const { result } = renderHook(
            () => useFilterDrawer(),
        );

        act(() => {
            result.current.open({ dept: "mercado" });
        });

        act(() => {
            result.current.confirm(onApply);
        });

        expect(onApply).toHaveBeenCalledWith({
            dept: "mercado",
        });

        expect(result.current.isOpen).toBe(false);
    });

    it("remains open when applying filters fails", () => {
        const onApply = vi.fn().mockReturnValue(false);

        const { result } = renderHook(
            () => useFilterDrawer(),
        );

        act(() => {
            result.current.open({});
        });

        act(() => {
            result.current.confirm(onApply);
        });

        expect(result.current.isOpen).toBe(true);
        expect(result.current.error).not.toBeNull();
    });

    it("clears applied filters immediately without confirmation", () => {
        const onApply = vi.fn().mockReturnValue(true);

        const { result } = renderHook(
            () => useFilterDrawer(),
        );

        act(() => {
            result.current.open({ dept: "mercado" });
        });

        act(() => {
            result.current.clearDraft(onApply);
        });

        expect(onApply).toHaveBeenCalledWith({});
        expect(result.current.draftFilters).toEqual({});
        expect(result.current.isOpen).toBe(true);
    });

    it("preserves the draft when clearing fails", () => {
        const onApply = vi.fn().mockReturnValue(false);

        const { result } = renderHook(
            () => useFilterDrawer(),
        );

        act(() => {
            result.current.open({ dept: "mercado" });
        });

        act(() => {
            result.current.clearDraft(onApply);
        });

        expect(result.current.draftFilters.dept).toBe("mercado");
        expect(result.current.error).not.toBeNull();
    });
});
