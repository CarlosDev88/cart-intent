import { afterEach, describe, expect, it, vi } from "vitest";
import {
    cleanup,
    fireEvent,
    render,
    screen,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { SearchBar } from "./SearchBar";

afterEach(cleanup);

describe("SearchBar", () => {
    function createProps() {
        return {
            value: "",
            onValueChange: vi.fn(),
            onSearch: vi.fn(),
            onClear: vi.fn(),
        };
    }

    it("renders an accessible search form", () => {
        render(<SearchBar {...createProps()} />);

        expect(screen.getByRole("search"))
            .toBeInTheDocument();

        expect(
            screen.getByRole("searchbox", {
                name: "Buscar productos",
            }),
        ).toBeInTheDocument();
    });

    it("displays the current search value", () => {
        render(<SearchBar {...createProps()} value="Arroz" />);

        expect(screen.getByRole("searchbox"))
            .toHaveValue("Arroz");
    });

    it("communicates changes to its consumer", () => {
        const props = createProps();

        render(<SearchBar {...props} />);

        fireEvent.change(screen.getByRole("searchbox"), {
            target: { value: "Leche" },
        });

        expect(props.onValueChange)
            .toHaveBeenCalledWith("Leche");
    });

    it("submits a search using the search button", async () => {
        const user = userEvent.setup();
        const props = createProps();

        render(<SearchBar {...props} value="Arroz" />);

        await user.click(screen.getByRole("button", {
            name: "Buscar",
        }));

        expect(props.onSearch)
            .toHaveBeenCalledWith("Arroz");
    });

    it("submits a search using the keyboard", async () => {
        const user = userEvent.setup();
        const props = createProps();

        render(<SearchBar {...props} value="Lentejas" />);

        await user.tab();

        expect(screen.getByRole("searchbox"))
            .toHaveFocus();

        await user.keyboard("{Enter}");

        expect(props.onSearch)
            .toHaveBeenCalledWith("Lentejas");
    });

    it("executes the clear callback", async () => {
        const user = userEvent.setup();
        const props = createProps();

        render(<SearchBar {...props} value="Arroz" />);

        await user.click(screen.getByRole("button", {
            name: "Limpiar búsqueda",
        }));

        expect(props.onClear).toHaveBeenCalledTimes(1);
    });

    it("hides the clear button for an empty search", () => {
        render(<SearchBar {...createProps()} />);

        expect(
            screen.queryByRole("button", {
                name: "Limpiar búsqueda",
            }),
        ).not.toBeInTheDocument();
    });

    it("disables all controls when requested", () => {
        render(
            <SearchBar
                {...createProps()}
                value="Arroz"
                disabled
            />,
        );

        expect(screen.getByRole("searchbox"))
            .toBeDisabled();

        expect(screen.getByRole("button", { name: "Buscar" }))
            .toBeDisabled();

        expect(screen.getByRole("button", {
            name: "Limpiar búsqueda",
        })).toBeDisabled();
    });
});
