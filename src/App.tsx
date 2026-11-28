import { HashRouter } from "react-router";

import type { JSX } from "react";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";

import { GuanteraRouter } from "@/router/GuanteraRouter";

function App(): JSX.Element {
  return (
    <HashRouter>
      <GuanteraProvider>
        <GuanteraRouter />
      </GuanteraProvider>
    </HashRouter>
  );
}

export default App;
