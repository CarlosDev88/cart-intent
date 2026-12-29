import { cleanup } from "@testing-library/react";
import { beforeEach, afterEach } from "vitest";

// Simulamos exclusivamente las operaciones del diálogo
// nativo que jsdom no implementa completamente.

export function installDialogMock(): void {
    const prototype = HTMLDialogElement.prototype;

    const descriptors = {
        showModal: Object.getOwnPropertyDescriptor(
            prototype,
            "showModal",
        ),
        close: Object.getOwnPropertyDescriptor(
            prototype,
            "close",
        ),
    };

    beforeEach(() => {
        Object.defineProperty(prototype, "showModal", {
            configurable: true,
            writable: true,
            value: function (this: HTMLDialogElement) {
                this.setAttribute("open", "");
            },
        });

        Object.defineProperty(prototype, "close", {
            configurable: true,
            writable: true,
            value: function (this: HTMLDialogElement) {
                this.removeAttribute("open");
            },
        });
    });

    afterEach(() => {
        cleanup();

        for (const [name, descriptor] of Object.entries(descriptors)) {
            if (descriptor) {
                Object.defineProperty(
                    prototype,
                    name,
                    descriptor,
                );
            } else {
                Reflect.deleteProperty(prototype, name);
            }
        }
    });
}
