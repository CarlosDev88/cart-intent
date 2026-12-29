import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    createProductPage,
} from "../test/fixtures/catalog.fixture";

import { searchService } from "./search.service";

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("searchService", () => {
    it("sends the search term, filters, pagination, sorting and cancellation signal", async () => {
        const response = {
            ...createProductPage(2),

            searchMode: "hybrid",
            matchMode: "strict",
        };

        const fetchMock = vi.fn<typeof fetch>()
            .mockResolvedValue(
                new Response(
                    JSON.stringify(response),
                    { status: 200 },
                ),
            );

        vi.stubGlobal("fetch", fetchMock);

        const controller = new AbortController();

        const result = await searchService.search(
            "agua mineral",
            2,
            controller.signal,
            {
                brand: ["cristal", "omi"],
            },
            "price-desc",
        );

        expect(fetchMock).toHaveBeenCalledTimes(1);

        const [input, options] = fetchMock.mock.calls[0];

        const url = new URL(
            String(input),
            "https://cartintent.example",
        );

        expect(url.pathname).toBe("/api/search");
        expect(url.searchParams.get("q")).toBe("agua mineral");
        expect(url.searchParams.get("page")).toBe("2");
        expect(url.searchParams.get("sort")).toBe("price-desc");

        expect(
            url.searchParams.getAll("brand"),
        ).toEqual(["cristal", "omi"]);

        expect(options?.signal).toBe(controller.signal);

        expect(result.searchMode).toBe("hybrid");
        expect(result.matchMode).toBe("strict");
    });

    it("rejects responses that do not satisfy the shared search contract", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn<typeof fetch>().mockResolvedValue(
                new Response(
                    JSON.stringify(createProductPage()),
                    { status: 200 },
                ),
            ),
        );

        await expect(
            searchService.search("leche", 1),
        ).rejects.toThrow();
    });
});
