import { AppRouter } from "./router/AppRouter";
import { MainLayout } from "./layouts/MainLayout";

import "./App.css";

function App() {
  return (
    <MainLayout>
      <AppRouter />
    </MainLayout>
  );
}

export default App;