import type { ComponentProps } from "react";

import {
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    fireEvent,
    render,
    screen,
    waitFor,
} from "@testing-library/react";

import {
    installDialogMock,
} from "../../../test/fixtures/share-dialog.fixture";

import { ShareDialog } from "./ShareDialog";

installDialogMock();

const shareUrl =
    "https://cartintent.example/" +
    "?dept=supermercado&page=2&view=list";

type ShareDialogProps =
    ComponentProps<typeof ShareDialog>;

function setup(
    overrides: Partial<ShareDialogProps> = {},
) {
    const props: ShareDialogProps = {
        isOpen: true,
        isWorking: false,

        url: shareUrl,
        hasCart: false,

        status: "idle",
        canNativeShare: false,

        onClose: vi.fn(),
        onCopy: vi.fn().mockResolvedValue(true),
        onNativeShare: vi.fn().mockResolvedValue(undefined),

        ...overrides,
    };

    return {
        ...render(<ShareDialog {...props} />),
        props,
    };
}

describe("ShareDialog", () => {
    it("remains inaccessible while closed", () => {
        setup({
            isOpen: false,
        });

        expect(
            screen.queryByRole("dialog"),
        ).not.toBeInTheDocument();
    });

    it("renders an accessible dialog with a read-only share URL", () => {
        setup();

        expect(
            screen.getByRole("dialog", {
                name: "Compartir búsqueda",
            }),
        ).toBeVisible();

        const input = screen.getByRole("textbox", {
            name: "Enlace de la búsqueda",
        });

        expect(input).toHaveValue(shareUrl);
        expect(input).toHaveAttribute("readonly");
    });

    it("warns that the shared cart can be modified by other users", () => {
        const { rerender, props } = setup({
            hasCart: true,
        });

        expect(
            screen.getByText(/cualquier persona/i),
        ).toBeVisible();

        rerender(
            <ShareDialog
                {...props}
                hasCart={false}
            />,
        );

        expect(
            screen.queryByText(/cualquier persona/i),
        ).not.toBeInTheDocument();
    });

    it("only exposes native sharing when supported", () => {
        const { rerender, props } = setup();

        expect(
            screen.queryByRole("button", {
                name: "Compartir en otras apps",
            }),
        ).not.toBeInTheDocument();

        rerender(
            <ShareDialog
                {...props}
                canNativeShare
            />,
        );

        expect(
            screen.getByRole("button", {
                name: "Compartir en otras apps",
            }),
        ).toBeVisible();
    });

    it("delegates clipboard and native sharing actions", async () => {
        const { props } = setup({
            canNativeShare: true,
        });

        fireEvent.click(
            screen.getByRole("button", {
                name: "Copiar enlace",
            }),
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Compartir en otras apps",
            }),
        );

        await waitFor(() => {
            expect(props.onCopy).toHaveBeenCalledTimes(1);
            expect(props.onNativeShare).toHaveBeenCalledTimes(1);
        });
    });

    it("announces successful clipboard operations", () => {
        setup({
            status: "copied",
        });

        expect(
            screen.getByRole("status"),
        ).toHaveTextContent("Enlace copiado.");
    });

    it("selects the URL when automatic copying fails", async () => {
        setup({
            onCopy: vi.fn().mockResolvedValue(false),
        });

        const input = screen.getByRole("textbox", {
            name: "Enlace de la búsqueda",
        }) as HTMLInputElement;

        fireEvent.click(
            screen.getByRole("button", {
                name: "Copiar enlace",
            }),
        );

        await waitFor(() => {
            expect(input).toHaveFocus();
            expect(input.selectionStart).toBe(0);
            expect(input.selectionEnd).toBe(shareUrl.length);
        });
    });

    it("disables sharing actions while an operation is pending", () => {
        setup({
            isWorking: true,
            canNativeShare: true,
        });

        expect(
            screen.getByRole("button", {
                name: "Copiar enlace",
            }),
        ).toBeDisabled();

        expect(
            screen.getByRole("button", {
                name: "Compartir en otras apps",
            }),
        ).toBeDisabled();

        expect(
            screen.getByRole("button", {
                name: "Cerrar",
            }),
        ).toBeEnabled();
    });

    it.each([
        "Cerrar",
        "Cerrar compartir",
    ])("requests closing through %s", (name) => {
        const { props } = setup();

        fireEvent.click(
            screen.getByRole("button", {
                name,
            }),
        );

        expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it("handles native dialog cancellation", () => {
        const { props } = setup();

        const dialog = screen.getByRole("dialog");

        const event = new Event("cancel", {
            cancelable: true,
        });

        fireEvent(dialog, event);

        expect(event.defaultPrevented).toBe(true);
        expect(props.onClose).toHaveBeenCalledTimes(1);
    });
});
