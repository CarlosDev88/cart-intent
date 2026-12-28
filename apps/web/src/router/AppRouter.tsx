import {
    Route,
    Routes,
} from "react-router-dom";

import { PLP } from "../pages/PLP";
import { PDP } from "../pages/PDP";
import { NotFound } from "../pages/NotFound";

// El router controla únicamente las páginas.
// Header, Footer y MiniCart permanecen fuera de Routes.

export function AppRouter() {
    return (
        <Routes>
            <Route path="/" element={<PLP />} />

            <Route path="/s" element={<PLP />} />

            <Route
                path="/producto/:productId"
                element={<PDP />}
            />

            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}