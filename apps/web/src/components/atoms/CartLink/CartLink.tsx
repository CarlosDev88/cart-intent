import {
    Link,
    useLocation,
    type LinkProps,
} from "react-router-dom";

import {
    readOrderFormId,
    withOrderFormId,
} from "../../../utils/cartParams";

interface CartLinkProps extends Omit<LinkProps, "to"> {
    to: string;
}

// Enlace interno que conserva el identificador
// del carrito durante la navegación.

export function CartLink({
    to,
    ...props
}: CartLinkProps) {
    const location = useLocation();

    const orderFormId = readOrderFormId(
        new URLSearchParams(location.search),
    );

    return (
        <Link
            {...props}
            to={withOrderFormId(to, orderFormId)}
        />
    );
}