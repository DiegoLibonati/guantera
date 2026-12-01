import { HashRouter } from "react-router";

import type { JSX } from "react";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import { NoticeProvider } from "@/contexts/NoticeContext/NoticeProvider";

import { GuanteraRouter } from "@/router/GuanteraRouter";

function App(): JSX.Element {
  return (
    <HashRouter>
      <GuanteraProvider>
        <NoticeProvider>
          <GuanteraRouter />
        </NoticeProvider>
      </GuanteraProvider>
    </HashRouter>
  );
}

export default App;
