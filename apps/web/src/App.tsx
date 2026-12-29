import { AppRouter } from "./router/AppRouter";
import { MainLayout } from "./layouts/MainLayout";

import { CartProvider } from "./contexts/CartProvider";
import { MiniCart } from "./components/organisms/MiniCart";

import { Button } from "./components/atoms/Button";
import { useCart } from "./hooks/useCart";

import "./App.css";

// Notifica los errores de compra cuando el minicart
// se encuentra cerrado.

function CartFeedback() {
  const {
    error,
    isOpen,
    hasLoadError,
    clearError,
    refreshCart,
  } = useCart();

  if (!error || isOpen) return null;

  return (
    <div
      className="cart-feedback"
      role="alert"
    >
      <p>{error}</p>

      <Button
        variant="secondary"
        onClick={
          hasLoadError
            ? refreshCart
            : clearError
        }
      >
        {hasLoadError
          ? "Reintentar"
          : "Cerrar aviso"}
      </Button>
    </div>
  );
}

function App() {
  return (
    <CartProvider>
      <MainLayout>
        <AppRouter />
      </MainLayout>

      <MiniCart />
      <CartFeedback />
    </CartProvider>
  );
}

export default App;