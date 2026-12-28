import { AppRouter } from "./router/AppRouter";

import "./App.css";

function App() {
  return (
    <>
      {/* Header global: se incorporará en el PR del catálogo. */}

      <main
        id="main-content"
        className="container app-main"
      >
        <AppRouter />
      </main>

      {/* Footer global: se incorporará en el PR del catálogo. */}
    </>
  );
}

export default App;