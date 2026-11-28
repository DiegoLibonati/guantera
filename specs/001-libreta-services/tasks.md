---
description: "Lista de tareas para implementar Guantera v1 — Libreta de services"
---

# Tasks: Guantera v1 — Libreta de services

**Input**: documentos de diseño en `specs/001-libreta-services/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/ui.md](./contracts/ui.md), [contracts/storage.md](./contracts/storage.md), [contracts/libreta-pdf.md](./contracts/libreta-pdf.md), [quickstart.md](./quickstart.md)

**Tests**: se incluyen. El plan los exige: Jest + Testing Library + jest-axe, con una cobertura de 70 % o más (research R19), y quickstart.md los usa como control automático. En cada historia, los tests van primero y tienen que fallar antes de implementar.

**Organización**: las tareas están agrupadas por user story, así cada historia se puede implementar y probar por separado.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: se puede hacer en paralelo, porque toca otros archivos y no depende de tareas sin terminar.
- **[Story]**: la user story de la tarea (US1 a US6, como en spec.md).
- Cada tarea dice la ruta exacta de sus archivos.

## Reglas que valen para todas las tareas

- **Sin comentarios** en ningún archivo: ni `//`, ni `/* */`, ni JSDoc, ni líneas `#` en nginx, Dockerfiles o YAML, ni pragmas como `// eslint-disable` o `@jest-environment` (principio 6, research R20). Las excepciones de ESLint se configuran por archivo en `eslint.config.js`.
- **Textos**: todo lo que ve el dueño sale de `src/constants/texts.ts`. Ningún componente escribe textos sueltos (FR-019).
- **Convenciones del boilerplate**:
  - imports con los alias `@/` (`src/`) y `@tests/` (`__tests__/`), y tipos con `import type`;
  - tipos de objetos con `interface`, por la regla `consistent-type-definitions`;
  - tipo de retorno explícito en cada función;
  - cada página y cada componente en su carpeta, con un `.tsx` y un `.css`;
  - cada service exporta por defecto un objeto en PascalCase con sus funciones como métodos, como `userService` en el boilerplate: `StorageService`, `LogbookPdfService` y `DownloadService`. Cuando una tarea nombra `readStoredData()`, `renderLogbookPdf()` o `downloadFile()`, es el método de ese objeto;
  - nombres de código en inglés y textos en español, según el glosario de data-model.md.
- **TypeScript**: `exactOptionalPropertyTypes` está activo. Las props opcionales que pueden recibir `undefined` explícito se declaran como `prop?: T | undefined`.
- **React Router 7**: `navigate()` puede devolver una promesa, así que se llama como `void navigate(...)` para cumplir `no-floating-promises`. Los handlers async se pasan como `onClick={() => { void handler(); }}`, por `no-misused-promises`.
- **Tests**:
  - van en `__tests__/<carpeta de src>/<Nombre>.test.ts(x)`, en carpetas planas como en el boilerplate (`__tests__/components/Action.test.tsx`), con el patrón `renderComponent` / `renderPage`;
  - cada test de página o de componente incluye `expect(await axe(container)).toHaveNoViolations()`;
  - `localStorage.clear()` va en `beforeEach`;
  - la fecha del sistema se fija con `jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0), advanceTimers: true })` y `userEvent.setup({ advanceTimers: jest.advanceTimersByTime })`, con `jest.useRealTimers()` en `afterEach`;
  - `jest.config.js` tiene `resetMocks: true`: las implementaciones de `jest.fn()` y `jest.mock()` se configuran dentro de cada test o de cada `beforeEach`.
- **Formato**: antes de dar por terminada una tarea, `npm run lint` tiene que pasar en sus archivos. Prettier corre como regla de ESLint, así que `npm run lint:fix` corrige el formato.
- **Commits**: el dueño commitea a mano. Ninguna tarea commitea.

---

## Fase 1: Setup (infraestructura compartida)

**Propósito**: traer el boilerplate, sacar lo que Guantera no usa (research R3) y dejar el tooling configurado.

- [x] T001 Clonar `https://github.com/DiegoLibonati/react-vite-boilerplate` en una carpeta temporal fuera del repo, fijarlo en la v2.0.1 con `git -C <carpeta> checkout 5f53a3efbab1a88a261fc9654e293392ca590ea6` (el repo no tiene tags) y copiarlo a la raíz del repo, con las mismas rutas.
  - **Se copian**: `.dockerignore`, `.editorconfig`, `.github/workflows/ci.yml`, `.husky/pre-commit`, `.npmrc`, `.nvmrc`, `.prettierignore`, `.prettierrc`, `.vscode/extensions.json`, `Dockerfile.development`, `Dockerfile.production`, `dev.docker-compose.yml`, `prod.docker-compose.yml`, `eslint.config.js`, `index.html`, `jest.config.js`, `nginx.conf`, `package.json`, `tsconfig.json`, `tsconfig.base.json`, `tsconfig.app.json`, `tsconfig.test.json`, `vite.config.ts`, `public/favicon.ico` y las carpetas `src/` y `__tests__/` completas.
  - **No se copian**: `LICENSE`, `README.md`, `.env.example`, `package-lock.json`, `public/icon-192.png`, `public/icon-512.png`, `public/manifest.json` ni `public/robots.txt`.
  - **`.gitignore`**: se conservan las dos líneas actuales (`!.claude/` y `.claude/settings.local.json`) y se suman las entradas del `.gitignore` del boilerplate, sin sus líneas de comentario.
- [x] T002 Borrar lo que research R3 saca del boilerplate.
  - **En `src/`**: `src/constants/envs.ts`, `src/types/envs.ts`, `src/types/responses.ts`, `src/types/states.ts`, `src/types/contexts.ts`, `src/types/hooks.ts`, `src/services/userService.ts`, `src/helpers/getLocalStorage.ts`, `src/assets/` (solo tiene comentarios), `src/components/ErrorBoundary/`, `src/components/Link/`, `src/components/UserCard/`, `src/contexts/CounterContext/`, `src/hooks/useCounterContext.tsx`, `src/pages/` completa (se rehace en US1), `src/router/PublicRoute.tsx` y `src/router/TemplateRouter.tsx`.
  - **En `__tests__/`**: `__tests__/__mocks__/envs.mock.ts`, `__tests__/__mocks__/mswHandlers.mock.ts`, `__tests__/__mocks__/mswServer.mock.ts`, `__tests__/__mocks__/users.mock.ts`, `__tests__/jest.polyfills-undici.ts`, `__tests__/components/ErrorBoundary.test.tsx`, `__tests__/components/Link.test.tsx`, `__tests__/components/UserCard.test.tsx`, `__tests__/helpers/getLocalStorage.test.ts`, `__tests__/pages/` completa y `__tests__/services/userService.test.ts`.
  - **Se editan**: en `src/types/props.ts` quedan solo `DefaultProps` y `ActionProps`; en `src/constants/vars.ts` se borra `LOCAL_STORAGE_TEMPLATE_KEY` y el archivo queda vacío hasta T017.
  - `src/App.tsx` queda roto hasta T030.
- [x] T003 Editar `package.json` y regenerar `package-lock.json`.
  - `"name": "guantera"` y `"version": "1.0.0"`.
  - Se sacan `msw` y `undici` de `devDependencies`.
  - Se instala `pdf-lib` en la versión exacta `1.17.1` con `npm install pdf-lib@1.17.1 --save-exact`, y `jest-axe@^11` y `@types/jest-axe` con `npm install -D`.
  - **Scripts**: `"lint": "eslint ."`, `"lint:fix": "eslint . --fix"`, y se borra `lint:all`, que quedaría igual que `lint:fix`.
  - **lint-staged**: la clave `"*.{ts,tsx}"` pasa a ser `"*.{js,ts,tsx}"`.
  - Se corre `npm install` para regenerar `package-lock.json`. Se mantienen los rangos del boilerplate (research R2).
- [x] T004 [P] Reescribir `index.html` con este contenido exacto: `<!doctype html>`, `<html lang="es-AR">`, y en `<head>` solo `<meta charset="utf-8" />`, `<meta name="viewport" content="width=device-width, initial-scale=1" />`, `<title>Guantera</title>` y `<link rel="icon" href="/favicon.ico" />`. En `<body>`, `<div id="root"></div>` y `<script type="module" src="/src/index.tsx"></script>`. Se sacan theme-color, description, keywords, author, OG, Twitter, apple-touch-icon, manifest, Google Fonts y `<noscript>` (R3, FR-015).
- [x] T005 [P] Editar `vite.config.ts`.
  - Se sacan `loadEnv`, la variable `env`, `server.proxy` y `build.rollupOptions` (`manualChunks`).
  - Se agrega `build.modulePreload: { polyfill: false }`, porque ese polyfill usa `fetch` (R16).
  - Se conserva el resto: alias `@` y `@tests`, `server` en el puerto 3000 con `host: "0.0.0.0"`, `strictPort` y `usePolling`, `preview` en el 3001, y `outDir`, `sourcemap: isDev`, `minify: "esbuild"` y `target: "ES2022"`.
- [x] T006 [P] Editar `jest.config.js`: se borra el comentario JSDoc `/** @type ... */` de la primera línea, y `setupFiles` queda solo con `"<rootDir>/__tests__/jest.polyfills.ts"`. El resto no cambia, incluido `coverageThreshold` en 70.
- [x] T007 [P] Reducir `__tests__/jest.polyfills.ts` a `TextEncoder` y `TextDecoder` de `node:util`, definidos con `Object.defineProperties(globalThis, …)` igual que en el boilerplate. Se sacan los streams, `BroadcastChannel`, `Blob`, `File` y `MessagePort` (R3).
- [x] T008 [P] Reescribir `__tests__/jest.setup.ts` y agregar `"jest-axe"` a `compilerOptions.types` en `tsconfig.test.json`.
  - `import "@testing-library/jest-dom"` y `import { toHaveNoViolations } from "jest-axe"` con `expect.extend(toHaveNoViolations)`.
  - **`<dialog>`**: `HTMLDialogElement.prototype.showModal` pone el atributo `open`, y `HTMLDialogElement.prototype.close` lo saca y despacha `new Event("close")` (R13).
  - **URLs de blob**: `URL.createObjectURL` devuelve `"blob:guantera-test"` y `URL.revokeObjectURL` no hace nada.
  - Las cuatro son **funciones comunes, no `jest.fn()`**: `resetMocks: true` borraría sus implementaciones antes de cada test. Los tests que necesitan contar llamadas usan `jest.spyOn`.
  - Se saca todo lo de MSW.
- [x] T009 [P] Reescribir `eslint.config.js` sin ningún comentario (R16, R20).
  - **Ignorados**: quedan `dist/**`, `node_modules/**` y `coverage/**`. Se sacan `*.config.js` y `vite.config.ts`, para que la regla sin comentarios también los revise.
  - **Regla sin comentarios**: se agrega un plugin local `guantera` con la regla `no-comments`. Su `create(context)` devuelve `{ Program() { for (const comment of context.sourceCode.getAllComments()) context.report({ loc: comment.loc, messageId: "noComment" }); } }`, con `meta: { type: "problem", schema: [], messages: { noComment: "El código no lleva comentarios (principio 6)." } }`. Se activa como `"guantera/no-comments": "error"` en un bloque con `files: ["**/*.{js,ts,tsx}"]`.
  - **Archivos de configuración**: un bloque **después** del bloque de TS, con `files: ["*.config.{js,ts}"]`, que aplica `tseslint.configs.disableTypeChecked` y `globals.node`. Así `eslint.config.js`, `jest.config.js` y `vite.config.ts` se revisan sin información de tipos.
  - **APIs de red**: un bloque con `files: ["src/**/*.{ts,tsx}"]` y estas dos reglas:
    - `"no-restricted-globals": ["error", "fetch", "XMLHttpRequest", "WebSocket", "EventSource"]`;
    - `"no-restricted-properties"` para `navigator.sendBeacon`, `window.fetch` y `globalThis.fetch`.
  - Se conservan todas las reglas actuales de TS, React, Prettier y tests.
- [x] T010 [P] Reescribir `nginx.conf`, corrigiendo el error de herencia de `add_header` del boilerplate (R3, R16, R17).
  - **Se conservan**: `listen 8080`, `server_name _`, `root`, `index`, `server_tokens off`, los logs y gzip.
  - **Se sacan**: el comentario, `location /users` y los `add_header` del bloque `server`.
  - **`location ~* \.(?:js|css|ico|png|svg|webp|woff2?)$`**: `Cache-Control "public, max-age=31536000, immutable"` y `try_files $uri =404`.
  - **`location /`**: `Cache-Control "no-cache, no-store, must-revalidate"` y `try_files $uri /index.html`.
  - **Headers en las dos `location`**, cada uno con `always`:
    - `Content-Security-Policy "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; font-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"`;
    - `X-Frame-Options "DENY"`;
    - `X-Content-Type-Options "nosniff"`;
    - `Referrer-Policy "strict-origin-when-cross-origin"`.
- [x] T011 [P] Renombrar el servicio `boilerplate-app` a `guantera-app` y la red `boilerplate-net` a `guantera-net` en `dev.docker-compose.yml` y `prod.docker-compose.yml`. Revisar que `Dockerfile.development` y `Dockerfile.production` no tengan líneas `#`; su contenido no cambia.
- [x] T012 [P] Editar `.github/workflows/ci.yml` (R20).
  - **Job `lint-and-audit`**: después de `npm run type-check`, se agrega el paso `name: Sin comentarios en CSS, HTML, nginx, Dockerfiles, YAML y configuración` con este `run: |`:
    - `if grep -rn --include='*.css' '/\*' src; then exit 1; fi`
    - `if grep -n '<!--' index.html; then exit 1; fi`
    - `if grep -nE '^[[:space:]]*#' nginx.conf Dockerfile.development Dockerfile.production dev.docker-compose.yml prod.docker-compose.yml .github/workflows/ci.yml .gitignore .dockerignore .editorconfig .husky/pre-commit; then exit 1; fi`
    - No se usa `! grep`, porque `set -e` no corta el paso con un comando negado.
  - **Job `testing`**: `npm run test` pasa a ser `npm run test:coverage`, así CI hace cumplir el umbral del 70 %.
  - **Job `build-docker`**: las imágenes pasan a llamarse `guantera:dev` y `guantera:prod`.
- [x] T013 [P] Reescribir `src/styles/global.css` sin comentarios y revisar que `src/index.css` solo tenga `@import "./styles/global.css";` (R18, FR-018, FR-020).
  - **Colores**, con el contraste ya calculado:

    | Variable             | Valor     | Contraste               |
    | -------------------- | --------- | ----------------------- |
    | `--color-background` | `#ffffff` | —                       |
    | `--color-text`       | `#1a1a1a` | 17,4:1 sobre blanco     |
    | `--color-text-muted` | `#4a4a4a` | 8,9:1                   |
    | `--color-primary`    | `#16213e` | 15,9:1 con texto blanco |
    | `--color-on-primary` | `#ffffff` | —                       |
    | `--color-border`     | `#6b6b6b` | 5,3:1                   |
    | `--color-error`      | `#b3261e` | 6,5:1                   |
    | `--color-focus`      | `#1a56db` | 6,2:1                   |

  - **Tipografía**: `--font-family-primary: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. Se saca Rajdhani.
  - **Espaciados**: los del boilerplate, en `rem`.
  - **Reset y base**:
    - el reset del boilerplate;
    - `html { font-size: 16px; }`, fijo por decisión del dueño. La letra al 200 % se logra con el zoom del navegador, no con la preferencia de tamaño de fuente;
    - `body` con `min-height: 100vh`, la fuente, `color: var(--color-text)`, `background-color: var(--color-background)` y `line-height: 1.5`;
    - `main { max-width: 40rem; margin: 0 auto; padding: var(--spacing-md); }`;
    - `h1, p, dd, label { overflow-wrap: anywhere; }`;
    - `:focus-visible { outline: 0.1875rem solid var(--color-focus); outline-offset: 0.125rem; }`;
    - la clase `.visually-hidden`, con `position: absolute`, `width: 1px`, `height: 1px`, `margin: -1px`, `padding: 0`, `overflow: hidden`, `clip: rect(0 0 0 0)`, `white-space: nowrap` y `border: 0`.
  - Se sacan `--header-height` y la regla de `a`.
- [x] T014 [P] Actualizar `__tests__/components/Action.test.tsx` para el `Action` adaptado:
  - sin `ariaLabel`, el nombre accesible es el texto visible (`getByRole("button", { name: "Guardar" })`);
  - con `ariaLabel`, se usa ese;
  - `type` es `"button"` por defecto y `"submit"` cuando se pide;
  - con `ariaDisabled`, tiene `aria-disabled="true"` y un clic no llama a `onClick`; sin `ariaDisabled` no tiene el atributo;
  - `ariaDescribedBy` se pasa a `aria-describedby`;
  - pasa axe.
- [x] T015 Adaptar `src/components/Action/Action.tsx`, `src/components/Action/Action.css` y `ActionProps` en `src/types/props.ts` (R3).
  - **`ActionProps`**: `id: string`, `type?: "button" | "submit" | undefined`, `ariaLabel?: string | undefined`, `ariaDisabled?: boolean | undefined`, `ariaDescribedBy?: string | undefined`, `onClick?: React.MouseEventHandler<HTMLButtonElement> | undefined`, más `children` y `className` de `DefaultProps`.
  - **Render**: `<button>` con `type={type ?? "button"}`, `aria-label={ariaLabel}`, `aria-disabled={ariaDisabled ? "true" : undefined}` y `aria-describedby={ariaDescribedBy}`. El `onClick` no hace nada si `ariaDisabled` es verdadero.
  - **CSS**:
    - `.action`: `min-height: 2.75rem`, `min-width: 2.75rem`, `padding: var(--spacing-sm) var(--spacing-md)`, `color: var(--color-on-primary)`, `background-color: var(--color-primary)`, `border: 0.125rem solid var(--color-primary)`, `border-radius: 0.5rem` y `cursor: pointer`;
    - `.action[aria-disabled="true"]`: `cursor: progress`, sin bajar el contraste.
  - Depende de T014.

**Checkpoint**: el tooling está listo. `src/App.tsx` todavía no compila; eso se resuelve en la Fase 2.

---

## Fase 2: Foundational (requisitos que bloquean todo)

**Propósito**: los tipos, los textos, el almacenamiento, el estado compartido, la confirmación y el router base, que usan todas las historias.

**⚠️ CRÍTICO**: ninguna historia puede empezar hasta terminar esta fase.

- [x] T016 [P] Crear `src/types/app.ts` con los tipos de data-model.md.
  - **`ServiceRecord`** (`interface`):

    | Campo       | Tipo             | Regla de data-model.md                                                                                                |
    | ----------- | ---------------- | --------------------------------------------------------------------------------------------------------------------- |
    | `id`        | `number`         | "Entero ≥ 1, único y nunca reutilizado"                                                                               |
    | `date`      | `string`         | "Fecha local en ISO `AAAA-MM-DD`, desde `1900-01-01` hasta hoy inclusive"                                             |
    | `km`        | `number`         | "Entero de 0 a 2.000.000"                                                                                             |
    | `workDone`  | `string`         | "En NFC, sin espacios al principio ni al final. De 1 a 500 caracteres, hasta 20 renglones, solo caracteres admitidos" |
    | `costCents` | `number \| null` | "Entero de 0 a 99.999.999.999, en centavos. `null` = sin costo"                                                       |

  - **`ServiceRecordData`**: `Omit<ServiceRecord, "id">`.
  - **`StoredData`** (`interface`):

    | Campo     | Tipo              | Regla de data-model.md                              |
    | --------- | ----------------- | --------------------------------------------------- |
    | `plate`   | `string`          | "Patente en el formato de RN1, con espacios"        |
    | `records` | `ServiceRecord[]` | "Se guardan en cualquier orden"                     |
    | `nextId`  | `number`          | "Entero ≥ 1, mayor que cualquier `id` de `records`" |

  - **`FieldErrorKey`**: la unión `"plateInvalid" | "dateRequired" | "dateInvalid" | "dateFuture" | "kmRequired" | "kmInvalid" | "kmTooHigh" | "workDoneRequired" | "workDoneUnsupportedCharacters" | "costInvalid" | "costTooHigh"`.
  - **`ParseResult<T>`**: `{ ok: true; value: T } | { ok: false; error: FieldErrorKey }`.
- [x] T017 [P] Escribir `src/constants/vars.ts` con `STORAGE_KEY = "guantera"`, `WORK_DONE_MAX_CHARS = 500`, `WORK_DONE_MAX_LINES = 20`, `KM_MAX = 2_000_000`, `COST_MAX_CENTS = 99_999_999_999` y `MIN_DATE_ISO = "1900-01-01"`.
- [x] T018 [P] Escribir `__tests__/constants/texts.test.ts` (contracts/ui.md).
  - Compara cada clave de `texts` con el texto exacto de las tablas "Mensajes" y "Títulos, campos y botones" de contracts/ui.md.
  - Revisa los caracteres especiales: `building` termina en "…" (U+2026), `noCost` es "—" (U+2014) y `recordHeading` usa "º" (U+00BA).
  - Prueba las funciones:
    - `recordHeading(1)` → `"Service N.º 1"`;
    - `recordCount(1)` → `"1 service registrado"` y `recordCount(3)` → `"3 services registrados"`;
    - `downloadedOn("28/11/2026")` → `"Descargada el 28/11/2026"`;
    - `pageFooter(1, 4)` → `"Página 1 de 4"`;
    - `deleteRecordQuestion("15/03/2026", "45.000 km")` → `"¿Eliminar el service del 15/03/2026 a 45.000 km? No se puede deshacer."`;
    - `deleteVehicleQuestion("AB 123 CD")` → `"¿Eliminar el vehículo AB 123 CD y todos sus services? No se puede deshacer. Si querés una copia, descargá la libreta antes."`.
- [x] T019 [P] Crear `src/constants/texts.ts` con `export const texts = { … } as const`, copiando los textos tal cual de la spec (FR-019).
  - **Mensajes**:

    | Clave                           | Texto                                                                                      |
    | ------------------------------- | ------------------------------------------------------------------------------------------ |
    | `plateInvalid`                  | "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC."       |
    | `dateRequired`                  | "Ingresá la fecha del service."                                                            |
    | `dateInvalid`                   | "La fecha no es válida. Usá el formato DD/MM/AAAA."                                        |
    | `dateFuture`                    | "La fecha no puede ser posterior a hoy."                                                   |
    | `kmRequired`                    | "Ingresá el kilometraje."                                                                  |
    | `kmInvalid`                     | "El kilometraje tiene que ser un número entero, sin decimales."                            |
    | `kmTooHigh`                     | "El kilometraje no puede superar los 2.000.000 km."                                        |
    | `workDoneRequired`              | "Ingresá qué se hizo."                                                                     |
    | `workDoneMaxChars`              | "Máximo 500 caracteres."                                                                   |
    | `workDoneMaxLines`              | "Máximo 20 renglones."                                                                     |
    | `workDoneUnsupportedCharacters` | "Sacá los emojis o símbolos especiales: no se pueden poner en la libreta."                 |
    | `costInvalid`                   | "El costo tiene que ser un monto en pesos, con hasta 2 decimales."                         |
    | `costTooHigh`                   | "El costo no puede superar $ 999.999.999,99."                                              |
    | `storageError`                  | "No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador."             |
    | `emptyList`                     | "Todavía no cargaste ningún service."                                                      |
    | `storageNotice`                 | "Tus datos se guardan solo en este dispositivo. Descargá la libreta para tener una copia." |
    | `building`                      | "Armando la libreta…"                                                                      |

  - **Títulos, campos y botones**:

    | Clave                                                | Texto                                          |
    | ---------------------------------------------------- | ---------------------------------------------- |
    | `appName`                                            | "Guantera"                                     |
    | `logbookSubtitle`                                    | "Libreta de services"                          |
    | `plateTitle`                                         | "Ingresá la patente de tu vehículo"            |
    | `plateLabel`                                         | "Patente"                                      |
    | `save` / `cancel`                                    | "Guardar" / "Cancelar"                         |
    | `edit` / `delete`                                    | "Editar" / "Eliminar"                          |
    | `addRecord`                                          | "Cargar service"                               |
    | `downloadLogbook`                                    | "Descargar libreta"                            |
    | `editPlate`                                          | "Corregir patente"                             |
    | `deleteVehicle`                                      | "Eliminar vehículo"                            |
    | `formTitleNew` / `formTitleEdit`                     | "Cargar service" / "Editar service"            |
    | `dateLabel` / `dateHint`                             | "Fecha" / "DD/MM/AAAA"                         |
    | `kmLabel`                                            | "Kilometraje"                                  |
    | `workDoneLabel`                                      | "Qué se hizo"                                  |
    | `costLabel`                                          | "Costo (opcional)"                             |
    | `fieldDate`, `fieldKm`, `fieldWorkDone`, `fieldCost` | "Fecha", "Kilometraje", "Qué se hizo", "Costo" |
    | `noCost`                                             | "—"                                            |

  - **Funciones**, que reciben textos ya formateados para no depender de los helpers:
    - `recordHeading(n: number)` → `` `Service N.º ${n}` ``;
    - `recordCount(n: number)` → `"1 service registrado"` si n es 1; si no, `` `${n} services registrados` ``;
    - `downloadedOn(date: string)` → `` `Descargada el ${date}` ``;
    - `pageFooter(page: number, total: number)` → `` `Página ${page} de ${total}` ``;
    - `deleteRecordQuestion(date: string, km: string)` → `` `¿Eliminar el service del ${date} a ${km}? No se puede deshacer.` ``;
    - `deleteVehicleQuestion(plate: string)` → `` `¿Eliminar el vehículo ${plate} y todos sus services? No se puede deshacer. Si querés una copia, descargá la libreta antes.` ``.
- [x] T020 [P] Crear `__tests__/__mocks__/storedData.mock.ts`, con fábricas que devuelven un objeto nuevo en cada llamada (jsdom no tiene `structuredClone`).
  - `createMockStoredData(): StoredData` devuelve el ejemplo de contracts/storage.md: `plate` `"AB 123 CD"`, `nextId` 4 y los records `{ id: 1, date: "2026-03-15", km: 45200, workDone: "Cambio de aceite y filtro de aceite", costCents: 8500000 }`, `{ id: 2, date: "2026-01-10", km: 30000, workDone: "Service de los 30.000\nCambio de correa", costCents: null }` y `{ id: 3, date: "2026-03-15", km: 45000, workDone: "Rotación de cubiertas", costCents: 0 }`.
  - `createMockEmptyStoredData(): StoredData` devuelve `{ plate: "AB 123 CD", records: [], nextId: 1 }`.
  - `seedStoredData(data: StoredData): void` hace `localStorage.setItem(STORAGE_KEY, JSON.stringify(data))`.
- [x] T021 [P] Escribir `__tests__/services/storageService.test.ts` (contracts/storage.md, FR-016, CL23).
  - **`readStoredData`**:
    - devuelve `null` sin la clave, con un JSON inválido y con una forma incorrecta: sin `plate`, `records` que no es array, un record con `km` en texto, `costCents` ausente, `nextId: 0`;
    - devuelve `null` si `Storage.prototype.getItem` lanza un error;
    - devuelve los datos de `createMockStoredData()` cuando están bien guardados.
  - **`writeStoredData`**: guarda el JSON bajo `"guantera"`. Si `jest.spyOn(Storage.prototype, "setItem")` lanza `new DOMException("", "QuotaExceededError")` o `SecurityError`, lanza `StorageUnavailableError`.
  - **`removeStoredData`**: borra la clave. Si `removeItem` lanza un error, lanza `StorageUnavailableError`.
- [x] T022 Implementar `src/services/storageService.ts`, que exporta por defecto el objeto `StorageService` (contracts/storage.md, research R4).
  - `export class StorageUnavailableError extends Error`, con `name = "StorageUnavailableError"`.
  - **Guarda de forma** `isStoredData(value: unknown): value is StoredData`:
    - `plate` es texto;
    - `nextId` es entero ≥ 1;
    - `records` es un array y cada record tiene `id` entero ≥ 1, `date` texto, `km` entero, `workDone` texto y `costCents` `null` o entero.
  - **`readStoredData(): StoredData | null`**: `window.localStorage.getItem(STORAGE_KEY)` y `JSON.parse` dentro de `try`. Nunca lanza.
  - **`writeStoredData(data: StoredData): void`**: `setItem(STORAGE_KEY, JSON.stringify(data))`. Cualquier error, incluido el de acceder a `window.localStorage`, se relanza como `StorageUnavailableError`.
  - **`removeStoredData(): void`**: lo mismo con `removeItem`.
  - Depende de T016 y T017.
- [x] T023 Crear `src/types/contexts.ts`, `src/types/hooks.ts` y `GuanteraProviderProps` en `src/types/props.ts`.
  - **`contexts.ts`**:
    - `export type ActionResult = { ok: true } | { ok: false; reason: "notFound" | "storage" }`;
    - `interface GuanteraContext` con `data: StoredData | null`, `registerPlate(plate: string): ActionResult`, `updatePlate(plate: string): ActionResult`, `deleteVehicle(): ActionResult`, `addRecord(record: ServiceRecordData): ActionResult`, `updateRecord(id: number, record: ServiceRecordData): ActionResult` y `deleteRecord(id: number): ActionResult`.
  - **`hooks.ts`**: `export type UseGuanteraContext = GuanteraContext`.
  - **`props.ts`**: `interface GuanteraProviderProps { children: React.ReactNode }`.
  - Depende de T016.
- [x] T024 [P] Escribir `__tests__/contexts/GuanteraProvider.test.tsx`, con un componente de prueba que usa `useGuanteraContext` (contracts/storage.md, FR-016, FR-017, CL22).
  - **Estado inicial**: `data` sale de `localStorage`, y es `null` sin la clave.
  - **`registerPlate("AB 123 CD")`**: escribe `{ plate: "AB 123 CD", records: [], nextId: 1 }`. Si la clave ya existe porque otra pestaña la escribió, no la pisa, `data` pasa a ser lo guardado y devuelve `notFound`.
  - **`addRecord`**: usa `id = nextId` y guarda `nextId + 1`.
  - **Lee lo último guardado**: escribir directo en `localStorage` un record nuevo, sin evento, y después llamar a `addRecord`. Tienen que quedar los dos (FR-017).
  - **`updateRecord`**: conserva el `id`. Con un `id` que ya no está en `localStorage`, devuelve `notFound` y no escribe.
  - **`deleteRecord`**: filtra el record sin cambiar `nextId`, y devuelve `notFound` si ya no existe.
  - **`updatePlate`**: conserva `records` y `nextId`.
  - **`deleteVehicle`**: borra la clave y deja `data` en `null`.
  - **Sin la clave**: cualquier acción salvo `registerPlate` devuelve `notFound`, no escribe y deja `data` en `null`.
  - **Error al guardar**: con `setItem` o `removeItem` que lanzan un error, la acción devuelve `storage`, y `data` y `localStorage` no cambian (FR-016).
  - **Evento `storage`**: `act(() => { window.dispatchEvent(new StorageEvent("storage", { key: "guantera" })); })` vuelve a leer, igual que con `key: null`. Con otra clave no cambia nada.
  - **Hook**: `useGuanteraContext` fuera del Provider lanza un error.
- [x] T025 Implementar `src/contexts/GuanteraContext/GuanteraContext.tsx`, `src/contexts/GuanteraContext/GuanteraProvider.tsx` y `src/hooks/useGuanteraContext.tsx`, con el patrón Context + Provider + hook del boilerplate (contracts/storage.md).
  - **`GuanteraContext.tsx`**: `createContext<GuanteraContext | null>(null)`.
  - **Estado**: `useState(() => readStoredData())`.
  - **Pasos de cada acción**, todos síncronos y sin `await`:
    1. `const current = readStoredData()`.
    2. Si falta lo que la acción necesita (el vehículo, el `id`, o en `registerPlate` que no haya vehículo), `setData(current)` y devuelve `{ ok: false, reason: "notFound" }`.
    3. Calcula `next` según la tabla "Cálculo de `next`" de contracts/storage.md.
    4. `writeStoredData(next)`, o `removeStoredData()` en `deleteVehicle`, dentro de `try`. Si captura `StorageUnavailableError`, devuelve `{ ok: false, reason: "storage" }` sin tocar el estado.
    5. `setData(next)` y devuelve `{ ok: true }`.
  - **Pestañas**: un `useEffect` escucha `window` `"storage"`. Si `event.key === STORAGE_KEY` o `event.key === null`, hace `setData(readStoredData())`. Se limpia al desmontar.
  - **Hook**: `useGuanteraContext` lanza `new Error("useGuanteraContext tiene que usarse dentro de GuanteraProvider")` sin el Provider.
  - Depende de T022 y T023.
- [x] T026 [P] Escribir `__tests__/components/ConfirmDialog.test.tsx` (research R13, contracts/ui.md "Confirmación").
  - Con `open={false}`, el `<dialog>` no tiene el atributo `open`.
  - Con `open={true}`:
    - se llama a `showModal` (con `jest.spyOn(HTMLDialogElement.prototype, "showModal")`) y el diálogo tiene `open`;
    - se ve la pregunta, y `aria-labelledby` apunta al `<p>` que la contiene;
    - están los botones "Eliminar" y "Cancelar", en ese orden;
    - el foco está en "Cancelar".
  - Clic en "Eliminar" llama a `onConfirm`, y clic en "Cancelar" llama a `onCancel`.
  - `fireEvent(dialog, new Event("cancel", { cancelable: true }))`, que es lo que pasa con Esc, llama a `onCancel`.
  - Pasar de `open={true}` a `open={false}` llama a `close`.
  - Pasa axe con el diálogo abierto.
- [x] T027 Implementar `src/components/ConfirmDialog/ConfirmDialog.tsx`, `src/components/ConfirmDialog/ConfirmDialog.css` y `ConfirmDialogProps` en `src/types/props.ts`.
  - **Props**: `id: string`, `open: boolean`, `question: string`, `onConfirm: () => void` y `onCancel: () => void`.
  - **Render**: `<dialog id={id} aria-labelledby={`${id}-question`} onCancel={(event) => { event.preventDefault(); onCancel(); }}>`, con un `<p id={`${id}-question`}>` y dos `Action`: `${id}-confirm` con `texts.delete` (llama a `onConfirm`) y `${id}-cancel` con `texts.cancel` (llama a `onCancel`).
  - **Apertura y cierre**: un `useEffect([open])`.
    - Si `open` y el diálogo no está abierto, llama a `showModal()` y enfoca `#${id}-cancel` con `dialogRef.current.querySelector`.
    - Si no `open` y está abierto, llama a `close()`.
  - **CSS**: `max-width: min(28rem, calc(100% - 2rem))`, padding en `rem`, `::backdrop` semitransparente y los botones con `flex-wrap: wrap`.
  - Depende de T019, T026 y T015.
- [x] T028 [P] Escribir `__tests__/router/VehicleRoute.test.tsx`, con `MemoryRouter initialEntries={["/x"]}`, `GuanteraProvider`, una ruta `/` que muestra "inicio" y una ruta `/x` hija de `<VehicleRoute />` que muestra "protegida" (research R21).
  - Sin datos guardados, se ve "inicio".
  - Con `seedStoredData(createMockStoredData())`, se ve "protegida".
  - Con datos, después de `localStorage.clear()` y un `StorageEvent` con `key: "guantera"`, vuelve a "inicio".
- [x] T029 Implementar `src/router/VehicleRoute.tsx`: devuelve `<Outlet />` si `useGuanteraContext().data` existe y `<Navigate to="/" replace />` si no. Depende de T025.
- [x] T030 Crear `src/router/GuanteraRouter.tsx` y reescribir `src/App.tsx`.
  - **`GuanteraRouter`**: `<Routes>` con una sola `<Route element={<VehicleRoute />} />`, todavía sin hijos. US1 agrega `/` y la ruta comodín, y US2, US5 y US6 agregan las rutas hijas.
  - **`App`**: `<HashRouter><GuanteraProvider><GuanteraRouter /></GuanteraProvider></HashRouter>`, sin ErrorBoundary.
  - `src/index.tsx` no cambia.
  - Depende de T029.

**Checkpoint**: `npm run lint`, `npm run type-check` y `npm test` pasan. Las historias ya pueden empezar.

---

## Fase 3: User Story 1 - Registrar la patente del vehículo (Priority: P1) 🎯 MVP

**Goal**: la primera vez, Guantera pide la patente, la valida según RN1, la guarda formateada y muestra la pantalla principal con la patente, el aviso de RF11 y la opción de cargar un service.

**Independent Test**: abrir Guantera sin datos, probar `ab-123-cd`, `AB 12 CD`, el campo vacío y los cuatro formatos de CA3. Comprobar que solo con una patente válida aparecen "AB 123 CD", "Cargar service" y el aviso (CA1–CA4, CA19). Es V1 en quickstart.md.

### Tests for User Story 1 ⚠️

> Escribirlos primero y comprobar que fallan.

- [x] T031 [P] [US1] Escribir `__tests__/helpers/parsePlate.test.ts` con una tabla de casos (RN1, CL1, CL2, data-model "Patente").
  - **Se aceptan**:
    - `"ab-123-cd"`, `"ab123cd"`, `"A B-123 CD"`, `"AB 123 CD"` y `"  ab123cd  "` → `"AB 123 CD"`;
    - `"abc123"` → `"ABC 123"`;
    - `"a 123 bcd"` → `"A 123 BCD"`;
    - `"123abc"` → `"123 ABC"`.
  - **Se rechazan con `plateInvalid`**: `"AB 12 CD"`, `"AB.123.CD"`, `"AB/123/CD"`, `"ÑB 123 CD"`, `"ÁB 123 CD"`, `"ß123cd"` (por el paso 2: `"ß".toUpperCase()` da `"SS"`), `"ABC-1234"`, `""` y `"   "`.
- [x] T032 [P] [US1] Escribir `__tests__/components/TextField.test.tsx`.
  - El `<label>` está asociado al `<input type="text">`: `getByLabelText("Patente")` lo encuentra.
  - Con `hint`, el texto de ayuda se ve y su id está en `aria-describedby`.
  - Con `error`, el mensaje se ve junto al campo, el input tiene `aria-invalid="true"` y el id del error está en `aria-describedby`. Sin `error`, no tiene `aria-invalid`.
  - `inputMode`, `autoCapitalize`, `autoCorrect`, `spellCheck` y `autoComplete` llegan al input como `inputmode`, `autocapitalize`, `autocorrect`, `spellcheck` y `autocomplete`.
  - Al escribir se llama a `onChange` con el valor.
  - Pasa axe con y sin error.
- [x] T033 [P] [US1] Escribir `__tests__/pages/PlatePage.test.tsx`, que renderiza `PlatePage` dentro de `MemoryRouter` y `GuanteraProvider` (contracts/ui.md P1).
  - El `<h1>` "Ingresá la patente de tu vehículo" tiene el foco al montar.
  - El campo "Patente" tiene `autocapitalize="characters"`, `autocorrect="off"`, `spellcheck="false"` y `autocomplete="off"`.
  - Hay un botón "Guardar" y no hay ningún botón "Cargar service" (CA1).
  - **Patente inválida**: con `"AB 12 CD"` o vacía, Guardar muestra `plateInvalid`, el foco va al campo y `localStorage` sigue vacío (CA4).
  - **Patente válida**: con `"ab-123-cd"`, `localStorage` guarda `{ plate: "AB 123 CD", records: [], nextId: 1 }` (CA2).
  - **Error al guardar**: con `setItem` que lanza un error, aparece `storageError` en `role="alert"`.
  - Pasa axe.
- [x] T034 [P] [US1] Escribir `__tests__/pages/HomePage.test.tsx`, que renderiza `HomePage` con `createMockEmptyStoredData()` guardado, dentro de `GuanteraProvider` y un `MemoryRouter` con `<Routes>`: `/` lleva a `HomePage` y `/services/nuevo` a un `<p>` "formulario" (contracts/ui.md P2).
  - El `<h1>` "AB 123 CD" tiene el foco al montar.
  - Se ve el aviso `storageNotice` (CA19).
  - El botón "Cargar service" lleva a "formulario".
  - No hay ningún botón para agregar otro vehículo (RF2).
  - Pasa axe.
- [x] T035 [P] [US1] Escribir `__tests__/router/GuanteraRouter.test.tsx`, que renderiza `<MemoryRouter><GuanteraProvider><GuanteraRouter /></GuanteraProvider></MemoryRouter>`.
  - En `/` sin datos, se ve el `<h1>` de P1.
  - En `/` con datos, se ve el `<h1>` "AB 123 CD".
  - `/cualquier-cosa` redirige a `/`.
  - **Flujo completo**: escribir `ab-123-cd` en P1 y tocar Guardar muestra P2 con "AB 123 CD", el aviso y "Cargar service", en la misma ruta (CA2, CA19).

### Implementation for User Story 1

- [x] T036 [P] [US1] Implementar `src/helpers/parsePlate.ts`: `parsePlate(raw: string): ParseResult<string>`, que aplica en orden los pasos de data-model "Patente (RN1)".
  1. `raw.trim()` no está vacío.
  2. Antes de pasar a mayúsculas, el valor coincide con `/^[A-Za-z0-9 -]+$/`.
  3. Sin espacios ni guiones y en mayúsculas, coincide con `^[A-Z]{2}[0-9]{3}[A-Z]{2}$`, `^[A-Z]{3}[0-9]{3}$`, `^[A-Z][0-9]{3}[A-Z]{3}$` o `^[0-9]{3}[A-Z]{3}$`.

  Si falla cualquier paso, devuelve `{ ok: false, error: "plateInvalid" }`. Si pasa, devuelve la forma compacta con un espacio en cada cambio entre letra y dígito: `compact.replace(/([A-Z])(?=[0-9])|([0-9])(?=[A-Z])/g, "$1$2 ")`.

- [x] T037 [US1] Implementar `src/components/TextField/TextField.tsx`, `src/components/TextField/TextField.css` y `TextFieldProps` en `src/types/props.ts`.
  - **Props**: `id`, `label`, `value`, `onChange: (value: string) => void`, y como opcionales `?: T | undefined` `hint`, `error`, `inputMode` (`"numeric" | "decimal"`), `autoCapitalize`, `autoCorrect`, `spellCheck` (`boolean`), `autoComplete` e `inputRef` (`React.Ref<HTMLInputElement>`).
  - **Render**:
    - `<div className="text-field">` con `<label htmlFor={id}>`;
    - si hay `hint`, `<p id={`${id}-hint`} className="text-field__hint">`;
    - `<input id={id} type="text" ref={inputRef} value onChange aria-invalid={error ? "true" : undefined}>`, con `aria-describedby` igual a los ids presentes de ayuda y error, o `undefined`;
    - si hay `error`, `<p id={`${id}-error`} className="text-field__error">`.
  - **CSS**:
    - el input con `width: 100%`, `min-height: 2.75rem`, `border: 0.125rem solid var(--color-border)` y padding en `rem`;
    - la ayuda en `var(--color-text-muted)` y el error en `var(--color-error)`.
- [x] T038 [US1] Implementar `src/pages/PlatePage/PlatePage.tsx` y `src/pages/PlatePage/PlatePage.css` (contracts/ui.md P1, FR-001).
  - **Estructura**: `<main>`, `<h1 ref tabIndex={-1}>{texts.plateTitle}</h1>`, enfocado en un `useEffect` al montar, y `<form noValidate>`.
  - **Formulario**: un `TextField` `id="plate"`, con `label={texts.plateLabel}`, `autoCapitalize="characters"`, `autoCorrect="off"`, `spellCheck={false}`, `autoComplete="off"` e `inputRef`, y un `Action type="submit"` `texts.save`. Debajo, `<div role="alert">` con `texts.storageError` cuando falla el guardado.
  - **Guardar** hace `event.preventDefault()` y llama a `parsePlate`.
    - Si falla, muestra `texts.plateInvalid` y enfoca el input.
    - Si pasa, llama a `registerPlate(value)`. Con `storage`, muestra la alerta. Con `ok` o `notFound`, no hace nada más, porque `RootRoute` pasa sola a P2.
  - Sin Cancelar.
- [x] T039 [US1] Implementar `src/pages/HomePage/HomePage.tsx` y `src/pages/HomePage/HomePage.css` (contracts/ui.md P2).
  - Lee `data` de `useGuanteraContext()` y, después de los hooks, devuelve `null` si `data` es `null`.
  - **Estructura**, en este orden del DOM: `<main>`, `<h1 ref tabIndex={-1}>{data.plate}</h1>` (enfocado al montar), `<p className="home-page__notice">{texts.storageNotice}</p>` y `<div className="home-page__actions">` con `Action id="add-record"` `texts.addRecord`, que hace `void navigate("/services/nuevo")`.
  - Las acciones van con `display: flex`, `flex-wrap: wrap` y `gap` en `rem`.
- [x] T040 [US1] Crear `src/router/RootRoute.tsx` y editar `src/router/GuanteraRouter.tsx` (contracts/ui.md "Rutas").
  - **`RootRoute`**: devuelve `<HomePage />` si `data` existe y `<PlatePage />` si no.
  - **`GuanteraRouter`**: agregar `<Route path="/" element={<RootRoute />} />` antes de la ruta de `VehicleRoute`, y `<Route path="*" element={<Navigate to="/" replace />} />` al final.

**Checkpoint**: US1 anda sola. Se puede registrar la patente y se ve la pantalla principal. "Cargar service" todavía lleva a `/` por la ruta comodín.

---

## Fase 4: User Story 2 - Cargar un service al salir del taller (Priority: P1) 🎯 MVP

**Goal**: cargar un service con fecha, kilometraje, qué se hizo y costo opcional, con todas las validaciones y mensajes de RN2–RN5, y verlo en la lista.

**Independent Test**: con una patente registrada, hacer los escenarios 1 a 12 de la User Story 2 y los ejemplos de data-model "Reglas de validación", y después recargar la página (V2 y V3 en quickstart.md).

### Tests for User Story 2 ⚠️

- [x] T041 [P] [US2] Escribir `__tests__/helpers/getToday.test.ts`, `__tests__/helpers/parseDate.test.ts` y `__tests__/helpers/formatDate.test.ts` (RN2, CL14, CL15, research R8).
  - **`getToday`**:
    - `getToday(new Date(2026, 10, 28, 23, 30))` → `"2026-11-28"`, en fecha local y no UTC;
    - `getToday(new Date(2026, 0, 5))` → `"2026-01-05"`.
  - **`parseDate`**, con hoy = `"2026-11-28"` y todos los ejemplos de data-model "Fecha (RN2)":
    - `"28/11/2026"` → `"2026-11-28"`;
    - `"29/11/2026"` → `dateFuture`;
    - `"31/02/2026"`, `"15/03/26"`, `"31/12/1899"`, `"5/3/2026"`, `"00/01/2026"`, `"15/13/2026"` y `"15-03-2026"` → `dateInvalid`;
    - `"29/02/2024"` → se acepta, y `"29/02/2025"` → `dateInvalid`;
    - `"01/01/1900"` → se acepta;
    - `""` y `"   "` → `dateRequired`;
    - `" 15/03/2026 "` → `"2026-03-15"`.
  - **`formatDate`**: `"2026-03-15"` → `"15/03/2026"`.
- [x] T042 [P] [US2] Escribir `__tests__/helpers/groupThousands.test.ts`, `__tests__/helpers/parseKm.test.ts` y `__tests__/helpers/formatKm.test.ts` (RN3, CL16, CL17).
  - **`groupThousands`**: 0 → `"0"`, 999 → `"999"`, 1000 → `"1.000"` y 1200000 → `"1.200.000"`.
  - **`parseKm`**, con los ejemplos de data-model "Kilometraje (RN3)":
    - `"45000"` y `"45.000"` → 45000;
    - `"1.200.000"` → 1200000;
    - `"0"` → 0;
    - `"2.000.000"` → se acepta;
    - `"2.000.001"` → `kmTooHigh`;
    - `"45,5"`, `"45.5"`, `"4.5000"`, `"-100"`, `"45 000"` y `"abc"` → `kmInvalid`;
    - `""` → `kmRequired`.
  - **`formatKm`**: 45000 → `"45.000 km"`, 0 → `"0 km"` y 1200000 → `"1.200.000 km"`.
- [x] T043 [P] [US2] Escribir `__tests__/helpers/parseCost.test.ts` y `__tests__/helpers/formatCost.test.ts`, con toda la tabla de data-model "Costo (RN5)" y CL18.
  - **`parseCost`**:
    - `"85000"` → 8500000;
    - `"85000,5"`, `"85000.50"`, `"85.000,50"` y `"$85.000,50"` → 8500050;
    - `"$ 85.000"` → 8500000;
    - `"0"` → 0;
    - `"1.234.56"` → 123456;
    - `"999.999.999,99"` → 99999999999;
    - `""` y `"  "` → `null`, sin error;
    - `"85000,555"`, `"85,000"`, `"-500"`, `"85 000"`, `"$"`, `",50"`, `"85."` y `"abc"` → `costInvalid`;
    - `"1.000.000.000"` → `costTooHigh`;
    - `"$ 85.000,00"`, como lo muestra el formulario al editar, → 8500000.
  - **`formatCost`**: 8500000 → `"$ 85.000,00"`, 8500050 → `"$ 85.000,50"`, 0 → `"$ 0,00"`, 123456 → `"$ 1.234,56"`, 99999999999 → `"$ 999.999.999,99"` y `null` → `"—"`.
- [x] T044 [P] [US2] Escribir `__tests__/helpers/normalizeWorkDone.test.ts`, `__tests__/helpers/workDoneLimits.test.ts` y `__tests__/helpers/validateWorkDone.test.ts` (RN4, CL7, CL8, CL19, CL26, CL27, research R7 y R10).
  - **`normalizeWorkDone`**: `"é"` → `"é"` (NFC) y `"a\tb"` → `"a b"`.
  - **Medidas**:
    - `countWorkDoneCharacters("  hola  ")` → 4;
    - `countWorkDoneLines("\n\nhola\nchau")` → 2, porque se cuenta sobre `trimStart`;
    - `countWorkDoneLines("hola\n")` → 2.
  - **`limitWorkDone(previous, next, inputType)`**:
    - si `next` no supera 500 caracteres ni 20 renglones, devuelve `next` normalizado;
    - con `inputType` `"insertText"` o `"insertLineBreak"` y `next` de 501 caracteres o de 21 renglones, devuelve `previous`;
    - con `"insertFromPaste"` o `"insertFromDrop"` y un texto de 600 caracteres, quedan los primeros 500;
    - con 25 renglones pegados, quedan los primeros 20;
    - con 30 renglones de 30 caracteres pegados, quedan 20 renglones y, de ahí, 500 caracteres;
    - los espacios del principio se conservan y no cuentan.
  - **`validateWorkDone`**:
    - `""` y `"   \n  "` → `workDoneRequired`;
    - `"  Cambio de aceite y filtro de aceite  "` → `"Cambio de aceite y filtro de aceite"`;
    - `"¿Pastillas? Sí — 2 × 1/2 €, 5W-30 «Elaion»"` → se acepta;
    - `"Cambio de aceite 🚗"`, `"Revisión ✓"`, `"Filtro → nuevo"`, `"Ωmega"`, `"★"` y `"中"` → `workDoneUnsupportedCharacters`;
    - cada carácter del conjunto admitido, recorriendo los rangos y los extras de `supportedCharacters.ts`, se acepta solo (salvo `\n`, que solo se acepta entre otros caracteres).
- [x] T045 [P] [US2] Escribir `__tests__/helpers/validateServiceRecordForm.test.ts`, con hoy = `"2026-11-28"` (FR-006).
  - `{ date: "15/03/2026", km: "45000", workDone: "Cambio de aceite y filtro de aceite", cost: "85000" }` → `{ ok: true, value: { date: "2026-03-15", km: 45000, workDone: "Cambio de aceite y filtro de aceite", costCents: 8500000 } }`.
  - El costo vacío da `costCents: null`.
  - Fecha, kilometraje y "Qué se hizo" vacíos dan los tres errores a la vez: `{ date: "dateRequired", km: "kmRequired", workDone: "workDoneRequired" }`, sin `cost`.
  - Cada campo tiene como mucho un error.
  - Se sacan los espacios del principio y del final de cada valor antes de validar.
- [x] T046 [P] [US2] Escribir `__tests__/components/WorkDoneField.test.tsx`, con un componente de prueba que guarda el valor en `useState` y lo pasa a `WorkDoneField` (R10).
  - El `<textarea>` tiene la etiqueta "Qué se hizo".
  - Con un valor inicial de 499 caracteres, escribir 2 más deja 500 y muestra "Máximo 500 caracteres." (CL8).
  - `user.paste` de 600 caracteres deja 500 y muestra el mismo mensaje (CL19).
  - Con 20 renglones, Enter no agrega otro y se ve "Máximo 20 renglones." (CL26).
  - Pegar 25 renglones deja 20.
  - Los mensajes de límite están en un elemento con `aria-live="polite"`.
  - Con `error`, se ve el mensaje y el `<textarea>` tiene `aria-invalid="true"` y `aria-describedby`.
  - Pasa axe.
- [x] T047 [P] [US2] Escribir `__tests__/components/ServiceRecordItem.test.tsx`, que renderiza el `<li>` dentro de un `<ul>` con cada record de `createMockStoredData()` (FR-008, CL20).
  - Hay un `<dl>` con los `<dt>` "Fecha", "Kilometraje", "Qué se hizo" y "Costo", con la clase `visually-hidden`.
  - Los `<dd>` muestran `"15/03/2026"`, `"45.200 km"`, el texto completo y `"$ 85.000,00"`.
  - El record 2 muestra `"—"` y el `<dd>` de su texto conserva el `"\n"` en `textContent`.
  - El record 3 muestra `"$ 0,00"`.
  - Pasa axe.
- [x] T048 [P] [US2] Escribir `__tests__/pages/ServiceRecordFormPage.test.tsx`, con `createMockEmptyStoredData()` guardado y `<MemoryRouter initialEntries={["/", "/services/nuevo"]} initialIndex={1}><GuanteraProvider><GuanteraRouter /></GuanteraProvider></MemoryRouter>`, y la fecha fijada en 28/11/2026 12:00 (User Story 2, contracts/ui.md P3).
  - **Estructura**:
    - el `<h1>` "Cargar service" tiene el foco al montar;
    - los campos "Fecha" (con la ayuda "DD/MM/AAAA" en `aria-describedby`), "Kilometraje" (`inputmode="numeric"`), "Qué se hizo" y "Costo (opcional)" (`inputmode="decimal"`) arrancan vacíos (escenario 1);
    - están los botones "Guardar" y "Cancelar".
  - **Guardar con datos válidos** (escenarios 2 y 3, CA5 y CA6):
    - con 15/03/2026, 45000, "Cambio de aceite y filtro de aceite" y 85000, vuelve a P2 y se ven "15/03/2026", "45.000 km", el texto y "$ 85.000,00";
    - con el costo vacío se ve "—".
  - **Costos** (escenario 4): `"85000.50"` y `"$ 85.000,50"` se ven como "$ 85.000,50".
  - **Errores**:
    - `"29/11/2026"` → `dateFuture` (escenario 5, CA7);
    - `"45,5"` → `kmInvalid` (escenario 6, CA8);
    - "Qué se hizo" con solo espacios → `workDoneRequired` (escenario 7, CA9);
    - los tres vacíos → los tres mensajes a la vez, el foco en "Fecha" y nada guardado (escenario 8);
    - `user.paste("Cambio de aceite 🚗")` → `workDoneUnsupportedCharacters` (escenario 12, CL27).
  - **Persistencia** (escenario 9, CA10): después de guardar, desmontar y volver a renderizar mantiene el service.
  - **Kilometraje menor** (CL4): con un service a 45.000 km guardado, cargar otro a 30.000 km se guarda sin ningún error.
  - **Service repetido** (CL6): cargar dos veces los mismos datos deja dos records con `id` distintos, y los dos se ven en la lista.
  - **Cancelar** con datos escritos vuelve a P2 sin guardar (escenario 11).
  - **Abierto directo**: con `initialEntries={["/services/nuevo"]}`, Guardar vuelve a `/`.
  - **Error al guardar**: con `setItem` que lanza un error, aparece `storageError` en `role="alert"` y los datos siguen escritos.
  - **Sin vehículo**, redirige a P1.
  - Pasa axe.
- [x] T049 [P] [US2] Agregar a `__tests__/pages/HomePage.test.tsx` un bloque con `createMockStoredData()` guardado: cada service se ve en un `<li>` de un `<ul>` con su fecha, su kilometraje, su texto completo y su costo ("$ 85.000,00", "—" y "$ 0,00") (FR-008).

### Implementation for User Story 2

- [x] T050 [US2] Agregar a `src/types/app.ts`:
  - `interface ServiceRecordFormValues { date: string; km: string; workDone: string; cost: string }`;
  - `type ServiceRecordFormField = keyof ServiceRecordFormValues`;
  - `type ServiceRecordFormErrors = Partial<Record<ServiceRecordFormField, FieldErrorKey>>`;
  - `type ServiceRecordFormResult = { ok: true; value: ServiceRecordData } | { ok: false; errors: ServiceRecordFormErrors }`.
- [x] T051 [P] [US2] Implementar `src/helpers/getToday.ts`, `src/helpers/parseDate.ts` y `src/helpers/formatDate.ts` (research R8, data-model "Fecha (RN2)").
  - **`getToday(now: Date = new Date()): string`**: arma `AAAA-MM-DD` con `getFullYear`, `getMonth() + 1` y `getDate()`, con ceros a la izquierda, y nunca con `toISOString()`.
  - **`parseDate(raw: string, todayIso: string): ParseResult<string>`**, sobre `raw.trim()`:
    1. No está vacío → si no, `dateRequired`.
    2. Coincide con `^(\d{2})/(\d{2})/(\d{4})$` → si no, `dateInvalid`.
    3. "El mes va de 1 a 12, el día existe en ese mes (con los bisiestos del calendario gregoriano) y la fecha es 01/01/1900 o posterior" → si no, `dateInvalid`. Bisiesto: `(y % 4 === 0 && y % 100 !== 0) || y % 400 === 0`.
    4. La fecha ISO no es posterior a `todayIso`, comparando los textos ISO → si no, `dateFuture`.
  - **`formatDate(iso: string): string`**: `DD/MM/AAAA`.
  - No se usa `Intl` ni `toLocaleString`.
- [x] T052 [P] [US2] Implementar `src/helpers/groupThousands.ts`, `src/helpers/parseKm.ts` y `src/helpers/formatKm.ts` (data-model "Kilometraje (RN3)").
  - **`groupThousands(value: number): string`**: el entero con "." cada tres cifras, sin `Intl`.
  - **`parseKm(raw: string): ParseResult<number>`**, sobre `raw.trim()`:
    1. No está vacío → si no, `kmRequired`.
    2. Coincide con `^(\d+|\d{1,3}(\.\d{3})+)$` → si no, `kmInvalid`.
    3. Sin los puntos, el número es ≤ `KM_MAX` (2.000.000) → si no, `kmTooHigh`.
  - **`formatKm(km: number): string`**: `` `${groupThousands(km)} km` ``.
- [x] T053 [US2] Implementar `src/helpers/parseCost.ts` y `src/helpers/formatCost.ts` (data-model "Costo (RN5)"). Depende de T052.
  - **`parseCost(raw: string): ParseResult<number | null>`**, sobre `raw.trim()`:
    1. Si está vacío, devuelve `{ ok: true, value: null }`.
    2. Coincide con `^\$?\s*(\d+|\d{1,3}(?:\.\d{3})+)(?:[.,](\d{1,2}))?$` → si no, `costInvalid`.
    3. "`parte entera × 100 + decimales` ≤ 99.999.999.999. Con un solo decimal, el dígito vale decenas de centavos" → si no, `costTooHigh`.
  - **`formatCost(costCents: number | null): string`**: `null` → `texts.noCost`; si no, `` `$ ${groupThousands(Math.floor(costCents / 100))},${String(costCents % 100).padStart(2, "0")}` ``, con un espacio común después de "$".
- [x] T054 [P] [US2] Crear `src/constants/supportedCharacters.ts` (data-model "Conjunto admitido", research R7).
  - `SUPPORTED_CODE_POINT_RANGES: readonly (readonly [number, number])[]` = `[[0x0a, 0x0a], [0x20, 0x7e], [0xa0, 0xff]]`.
  - `SUPPORTED_EXTRA_CODE_POINTS: ReadonlySet<number>` con estos 27: U+20AC, U+201A, U+0192, U+201E, U+2026, U+2020, U+2021, U+02C6, U+2030, U+0160, U+2039, U+0152, U+017D, U+2018, U+2019, U+201C, U+201D, U+2022, U+2013, U+2014, U+02DC, U+2122, U+0161, U+203A, U+0153, U+017E y U+0178.
  - `isSupportedCodePoint(codePoint: number): boolean` va aparte, en `src/helpers/isSupportedCodePoint.ts`, porque es lógica y no un dato.
- [x] T055 [US2] Implementar `src/helpers/normalizeWorkDone.ts`, `src/helpers/workDoneLimits.ts` y `src/helpers/validateWorkDone.ts` (data-model "Qué se hizo (RN4)", research R10). Depende de T054.
  - **`normalizeWorkDone(value: string): string`**: `value.normalize("NFC").replace(/\t/g, " ")`.
  - **`workDoneLimits.ts`** exporta un solo objeto, `workDoneLimits`, cuyas claves son estas tres funciones:
    - `countWorkDoneCharacters(v)` = `v.trim().length`;
    - `countWorkDoneLines(v)` = cantidad de `"\n"` en `v.trimStart()` + 1;
    - `limitWorkDone(previous: string, next: string, inputType: string | undefined): string`.
  - **`limitWorkDone`**:
    1. Normaliza `next`.
    2. Si no supera `WORK_DONE_MAX_CHARS` ni `WORK_DONE_MAX_LINES`, lo devuelve.
    3. Si `inputType` empieza con `"insert"` y no es `"insertFromPaste"` ni `"insertFromDrop"`, devuelve `previous`.
    4. Si no, recorta: separa los espacios del principio (`/^\s*/`), del resto toma los primeros 20 renglones y, de ahí, los primeros 500 caracteres, y devuelve los espacios del principio más ese recorte.
  - **`validateWorkDone(value: string): ParseResult<string>`**, sobre `normalizeWorkDone(value).trim()`:
    1. No está vacío → si no, `workDoneRequired`.
    2. Cada carácter, recorrido con `for…of` (por code point), cumple `isSupportedCodePoint` → si no, `workDoneUnsupportedCharacters`.

    Si pasa, devuelve el texto recortado.
- [x] T056 [US2] Implementar `src/helpers/validateServiceRecordForm.ts`: `validateServiceRecordForm(values: ServiceRecordFormValues, todayIso: string): ServiceRecordFormResult`.
  - Valida los cuatro campos siempre, sin cortar en el primero que falla, con `parseDate`, `parseKm`, `validateWorkDone` y `parseCost`.
  - Junta un error por campo y, si no hay errores, arma el `ServiceRecordData` (FR-006).
  - Depende de T050–T055.
- [x] T057 [US2] Implementar `src/components/WorkDoneField/WorkDoneField.tsx`, `src/components/WorkDoneField/WorkDoneField.css` y `WorkDoneFieldProps` en `src/types/props.ts` (R10, contracts/ui.md P3).
  - **Props**: `id`, `value`, `onChange: (value: string) => void`, `error?: string | undefined` y `textareaRef?: React.Ref<HTMLTextAreaElement> | undefined`.
  - **Render**:
    - `<label htmlFor={id}>{texts.workDoneLabel}</label>`;
    - `<textarea id value ref aria-invalid aria-describedby>`, cuyo `onChange` llama a `onChange(workDoneLimits.limitWorkDone(value, event.target.value, event.nativeEvent instanceof InputEvent ? event.nativeEvent.inputType : undefined))`;
    - `<p id={`${id}-limit`} aria-live="polite">`, que muestra `texts.workDoneMaxChars` si `workDoneLimits.countWorkDoneCharacters(value) === 500` y `texts.workDoneMaxLines` si `workDoneLimits.countWorkDoneLines(value) === 20` (pueden verse los dos);
    - `<p id={`${id}-error`}>` con el error, si hay.
  - `aria-describedby` incluye el id del límite y, si hay error, el del error.
  - **CSS**: `width: 100%`, `min-height: 8rem`, `resize: vertical` y el borde y padding de `TextField`.
  - Depende de T055.
- [x] T058 [US2] Implementar `src/components/ServiceRecordItem/ServiceRecordItem.tsx`, `src/components/ServiceRecordItem/ServiceRecordItem.css` y `ServiceRecordItemProps { record: ServiceRecord }` en `src/types/props.ts` (contracts/ui.md "Cada service de la lista").
  - **Render**: `<li className="service-record-item">` con un `<dl>` de cuatro `<div>`. Cada uno tiene un `<dt className="visually-hidden">`, con `texts.fieldDate`, `texts.fieldKm`, `texts.fieldWorkDone` o `texts.fieldCost`, y su `<dd>`:
    - `<dd id={`service-record-${record.id}-date`}>` con `formatDate(record.date)`;
    - `<dd id={`service-record-${record.id}-km`}>` con `formatKm(record.km)`;
    - `<dd className="service-record-item__work-done">` con `record.workDone`;
    - `<dd>` con `formatCost(record.costCents)`.
  - **CSS**: `.service-record-item__work-done { white-space: pre-wrap; overflow-wrap: anywhere; }`, y el `<li>` con borde `var(--color-border)` y padding en `rem`.
- [x] T059 [P] [US2] Crear `src/hooks/useRouter.tsx` y `interface UseRouter { goBack: () => void; goHome: () => void }` en `src/types/hooks.ts` (research R12). El hook usa `useLocation()` y `useNavigate()`, y devuelve dos funciones:
  - `goHome()` hace `void navigate("/", { replace: true })`;
  - `goBack()` llama a `goHome()` si `location.key === "default"`, porque la URL se abrió directo, y si no hace `void navigate(-1)`.
- [x] T060 [US2] Implementar `src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx` y `src/pages/ServiceRecordFormPage/ServiceRecordFormPage.css` en modo "cargar" (contracts/ui.md P3, FR-005–FR-007).
  - **Estado**: `values` (`ServiceRecordFormValues`, todo vacío), `errors` (`ServiceRecordFormErrors`) y `storageError` (`boolean`). Hay un ref por campo.
  - **Estructura**: `<main>`, `<h1 ref tabIndex={-1}>{texts.formTitleNew}</h1>` (enfocado al montar) y `<form noValidate>` con:
    - `TextField id="service-record-date"`, con `label={texts.dateLabel}` y `hint={texts.dateHint}`, sin `inputMode`;
    - `TextField id="service-record-km"`, con `inputMode="numeric"`;
    - `WorkDoneField id="service-record-work-done"`;
    - `TextField id="service-record-cost"`, con `label={texts.costLabel}` e `inputMode="decimal"`;
    - `Action type="submit"` `texts.save` y `Action` `texts.cancel`, que llama a `goBack`;
    - `<div role="alert">` con `texts.storageError` cuando corresponde.
  - El mensaje de cada campo sale de `texts[errors.campo]`.
  - **Guardar** hace `preventDefault()`, `setStorageError(false)` y `validateServiceRecordForm(values, getToday())`.
    - Con errores, los muestra y enfoca el primero, en el orden fecha, kilometraje, qué se hizo y costo.
    - Sin errores, llama a `addRecord(value)`. Con `ok`, `goBack()`. Con `notFound`, `goHome()`. Con `storage`, muestra la alerta y deja los datos escritos.
  - `goBack` y `goHome` salen de `useRouter()`.
  - Depende de T037, T056, T057 y T059.
- [x] T061 [US2] Editar `src/router/GuanteraRouter.tsx` para agregar `<Route path="/services/nuevo" element={<ServiceRecordFormPage />} />` como hija de la ruta de `VehicleRoute`.
- [x] T062 [US2] Editar `src/pages/HomePage/HomePage.tsx` y `src/pages/HomePage/HomePage.css`: después de las acciones, si `data.records.length > 0`, va un `<ul className="home-page__list">` con un `<ServiceRecordItem key={record.id} record={record} />` por record, en el orden guardado. US3 agrega el orden. La lista va con `display: grid` y `gap` en `rem`.

**Checkpoint**: US1 + US2 forman el MVP. Se registra la patente, se cargan services con todas las validaciones y se ven en la lista después de recargar.

---

## Fase 5: User Story 3 - Ver los services ordenados (Priority: P2)

**Goal**: la lista muestra los services del más reciente al más antiguo según RN6, y sin services muestra "Todavía no cargaste ningún service.".

**Independent Test**: cargar los tres services de RN6 en el orden 45.200, 30.000 y 45.000, uno con una fecha anterior a todos, y dos con la misma fecha y el mismo kilometraje. Revisar el orden de la lista (V4 en quickstart.md).

### Tests for User Story 3 ⚠️

- [x] T063 [P] [US3] Escribir `__tests__/helpers/sortServiceRecords.test.ts` (RN6, CL5, CL9, CL21, data-model "Orden").
  - Con los records de `createMockStoredData()`, `sortServiceRecordsForLogbook` da los km 30000, 45000 y 45200, y `sortServiceRecordsForList` da 45200, 45000 y 30000.
  - Con dos records de la misma fecha y el mismo km, en la libreta va primero el `id` menor y en la lista va último.
  - Un record con fecha anterior a todos queda primero en la libreta y último en la lista.
  - La lista es exactamente la libreta al revés.
  - No se modifica el array recibido.
- [x] T064 [P] [US3] Agregar a `__tests__/pages/HomePage.test.tsx`:
  - con `createMockStoredData()`, los `<li>` aparecen en el orden 45.200 km, 45.000 km y 30.000 km (escenario 1);
  - con `createMockEmptyStoredData()`, se ve un `<p>` "Todavía no cargaste ningún service.", no hay ningún `<ul>` y el aviso `storageNotice` sigue visible (escenario 3, FR-014).

### Implementation for User Story 3

- [x] T065 [US3] Implementar `src/helpers/sortServiceRecords.ts`, que exporta un solo objeto, `sortServiceRecords`, cuyas claves son estas dos funciones:
  - `sortServiceRecordsForLogbook(records: readonly ServiceRecord[]): ServiceRecord[]` ordena una copia por `date` ascendente (comparando el texto ISO), después por `km` ascendente y después por `id` ascendente.
  - `sortServiceRecordsForList(records)` devuelve `sortServiceRecordsForLogbook(records).reverse()`.
- [x] T066 [US3] Editar `src/pages/HomePage/HomePage.tsx`.
  - La lista recorre `sortServiceRecords.sortServiceRecordsForList(data.records)`.
  - Si no hay records, en lugar del `<ul>` va `<p className="home-page__empty">{texts.emptyList}</p>` (FR-008).

**Checkpoint**: la lista respeta RN6 y muestra el estado vacío.

---

## Fase 6: User Story 4 - Descargar la libreta en PDF (Priority: P2)

**Goal**: descargar `guantera-[patente].pdf`, en A5 vertical, con la portada, una hoja por service en el orden de la libreta y "Página X de Y" en cada hoja (RN7).

**Independent Test**: con 0, 1, 3 y 100 services, descargar la libreta y revisar el nombre, la cantidad de hojas, el tamaño y el contenido de cada hoja (V5, V6 y V11 en quickstart.md).

### Tests for User Story 4 ⚠️

- [x] T067 [P] [US4] Escribir `__tests__/helpers/getLogbookFileName.test.ts`: `"AB 123 CD"` → `"guantera-AB123CD.pdf"`, `"123 ABC"` → `"guantera-123ABC.pdf"` y `"AC 456 DE"` → `"guantera-AC456DE.pdf"` (CA15, CA17).
- [x] T068 [P] [US4] Escribir `__tests__/helpers/buildLogbookContent.test.ts`, con `createMockStoredData()` y hoy = `"2026-11-28"` (RN7, CA13, CA14, CA6, CL9).
  - **Archivo y portada**:
    - `fileName` es `"guantera-AB123CD.pdf"`;
    - `cover` es `{ title: "Guantera", subtitle: "Libreta de services", plate: "AB 123 CD", downloadedOn: "Descargada el 28/11/2026", recordCount: "3 services registrados", footer: "Página 1 de 4" }`.
  - **Hojas**:
    - `pages` tiene 3 hojas, con `heading` "Service N.º 1", "Service N.º 2" y "Service N.º 3";
    - los `km` son "30.000 km", "45.000 km" y "45.200 km";
    - las `date` son "10/01/2026", "15/03/2026" y "15/03/2026";
    - los `cost` son "—", "$ 0,00" y "$ 85.000,00";
    - `workDone` es el texto con su `"\n"`;
    - los `footer` van de "Página 2 de 4" a "Página 4 de 4";
    - `totalPages` es 4.
  - **Un solo service**: `recordCount` dice "1 service registrado" y `totalPages` es 2.
  - **Renumeración**: si se saca el record de 30.000 km, el de 45.000 km pasa a ser "Service N.º 1".
- [x] T069 [P] [US4] Escribir `__tests__/helpers/wrapText.test.ts`, con `measure = (text) => text.length` y `maxWidth = 10`.
  - `"hola mundo cruel"` → `["hola mundo", "cruel"]`.
  - `"a\n\nb"` → `["a", "", "b"]`, porque un renglón vacío ocupa un renglón.
  - `"abcdefghijklmnop"` → `["abcdefghij", "klmnop"]`, porque una palabra más ancha se corta por caracteres.
  - `"uno abcdefghijklmnop dos"` → `["uno", "abcdefghij", "klmnop dos"]`.
  - Ningún renglón devuelto mide más que `maxWidth`.
- [x] T070 [P] [US4] Escribir `__tests__/services/logbookPdfService.test.ts`, con pdf-lib real (contracts/libreta-pdf.md, research R6, R7 y R15, SC-006, CL10, CL20).
  - **Hojas y tamaño**: se arma el contenido con `buildLogbookContent` y se lee el PDF con `PDFDocument.load(bytes, { updateMetadata: false })`.
    - Con 1, 3 y 100 records hay 2, 4 y 101 hojas. Los 100 records se generan en el test.
    - Cada hoja mide `toBeCloseTo(419.53)` × `toBeCloseTo(595.28)`.
  - **Metadatos**: `getTitle()`, `getAuthor()`, `getProducer()`, `getCreator()`, `getCreationDate()` y `getModificationDate()` son `undefined`.
  - **Mismo archivo** (CA21): el mismo contenido renderizado dos veces da los mismos bytes.
  - **Conjunto de caracteres (R7)**:
    - con `StandardFonts.Helvetica` y `StandardFonts.HelveticaBold` incrustadas, `font.encodeText(String.fromCodePoint(cp))` no lanza para ningún code point de `supportedCharacters.ts` salvo `0x0a`;
    - sí lanza para "🚗", "✅", "✓", "→", "★", "Ω" y "中";
    - si algún carácter admitido falla, se para y se consulta al dueño (principio 3), sin tocar el test ni el conjunto.
  - **Casos adversos (R15)**: los cinco textos tienen que pasar `validateWorkDone`:
    - `"W".repeat(500)`;
    - `"@".repeat(500)`;
    - `"@" + "\n".repeat(19) + "@".repeat(480)`;
    - `"@" + "\n".repeat(19) + Array.from({ length: 19 }, () => "@".repeat(24)).join(" ")`;
    - `Array.from({ length: 20 }, () => "@".repeat(24)).join("\n")`.

    Para cada uno, `fitWorkDoneText(texto, helvetica, LOGBOOK_CONTENT_WIDTH, LOGBOOK_WORK_DONE_MAX_HEIGHT)` da:
    - `size >= 7`;
    - `lines.length * size * 1.25 <= LOGBOOK_WORK_DONE_MAX_HEIGHT`;
    - ningún renglón más ancho que `LOGBOOK_CONTENT_WIDTH`.

    Además, renderizar una libreta con esos cinco records da exactamente 6 hojas.

  - **Texto común**: `"Cambio de aceite y filtro de aceite"` da `size === 11`.
- [x] T071 [P] [US4] Escribir `__tests__/services/downloadService.test.ts` (research R14).
  - Se espía `HTMLAnchorElement.prototype.click` con `mockImplementation(() => undefined)`, porque jsdom no navega, y se espían `URL.createObjectURL` y `URL.revokeObjectURL`.
  - `downloadFile(bytes, "guantera-AB123CD.pdf", "application/pdf")`:
    - crea un `Blob` de tipo `application/pdf`;
    - hace un clic en un `<a>` con `download="guantera-AB123CD.pdf"` y `href="blob:guantera-test"`;
    - saca el `<a>` del DOM;
    - con fake timers, llama a `revokeObjectURL` después de avanzar 40.000 ms.
- [x] T072 [P] [US4] Agregar a `__tests__/pages/HomePage.test.tsx` un bloque de descarga, con `jest.mock("@/services/logbookPdfService")` y `jest.mock("@/services/downloadService")`, y las implementaciones configuradas en cada test (FR-011, FR-012, CA16, contracts/ui.md P2).
  - **Sin services**: el botón "Descargar libreta" muestra "Todavía no cargaste ningún service." en `role="status"` y no llama a `renderLogbookPdf` ni a `downloadFile` (CA16).
  - **Con services**: `renderLogbookPdf` devuelve una promesa que el test resuelve a mano.
    - Mientras está pendiente, `role="status"` dice "Armando la libreta…", el botón tiene `aria-disabled="true"` y un segundo clic no vuelve a llamar a `renderLogbookPdf`.
    - Al resolverla, se llama a `downloadFile` con `(bytes, "guantera-AB123CD.pdf", "application/pdf")`, el botón pierde `aria-disabled` y el status queda vacío.
  - Pasa axe mientras se arma la libreta.

### Implementation for User Story 4

- [x] T073 [US4] Agregar a `src/constants/vars.ts` la geometría de contracts/libreta-pdf.md, a `src/types/app.ts` los tipos de la libreta y crear `src/types/states.ts`.
  - **Constantes en `vars.ts`**:

    | Constante                        | Valor                                                                                                                                      |
    | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
    | `LOGBOOK_PAGE_WIDTH`             | 419.53                                                                                                                                     |
    | `LOGBOOK_PAGE_HEIGHT`            | 595.28                                                                                                                                     |
    | `LOGBOOK_MARGIN_X`               | 40                                                                                                                                         |
    | `LOGBOOK_CONTENT_WIDTH`          | `LOGBOOK_PAGE_WIDTH - 2 * LOGBOOK_MARGIN_X` (339,53)                                                                                       |
    | `LOGBOOK_CONTENT_TOP`            | 547.28                                                                                                                                     |
    | `LOGBOOK_CONTENT_BOTTOM`         | 56                                                                                                                                         |
    | `LOGBOOK_FOOTER_Y`               | 28                                                                                                                                         |
    | `LOGBOOK_FOOTER_SIZE`            | 9                                                                                                                                          |
    | `LOGBOOK_HEADING_SIZE`           | 18                                                                                                                                         |
    | `LOGBOOK_HEADING_HEIGHT`         | 32                                                                                                                                         |
    | `LOGBOOK_LABEL_SIZE`             | 10                                                                                                                                         |
    | `LOGBOOK_VALUE_SIZE`             | 12                                                                                                                                         |
    | `LOGBOOK_VALUE_X`                | 130                                                                                                                                        |
    | `LOGBOOK_ROW_HEIGHT`             | 24                                                                                                                                         |
    | `LOGBOOK_WORK_DONE_LABEL_HEIGHT` | 16                                                                                                                                         |
    | `LOGBOOK_WORK_DONE_MAX_SIZE`     | 11                                                                                                                                         |
    | `LOGBOOK_WORK_DONE_MIN_SIZE`     | 7                                                                                                                                          |
    | `LOGBOOK_WORK_DONE_SIZE_STEP`    | 0.5                                                                                                                                        |
    | `LOGBOOK_LINE_HEIGHT_FACTOR`     | 1.25                                                                                                                                       |
    | `LOGBOOK_WORK_DONE_MAX_HEIGHT`   | `LOGBOOK_CONTENT_TOP - LOGBOOK_HEADING_HEIGHT - 3 * LOGBOOK_ROW_HEIGHT - LOGBOOK_WORK_DONE_LABEL_HEIGHT - LOGBOOK_CONTENT_BOTTOM` (371,28) |

    Para la portada: `LOGBOOK_COVER_TITLE_SIZE = 28`, `LOGBOOK_COVER_SUBTITLE_SIZE = 16`, `LOGBOOK_COVER_PLATE_SIZE = 24` y `LOGBOOK_COVER_TEXT_SIZE = 12`.

  - **Tipos en `app.ts`**:
    - `interface CoverPage { title; subtitle; plate; downloadedOn; recordCount; footer }`, todos `string`;
    - `interface RecordPage { heading; date; km; workDone; cost; footer }`, todos `string`;
    - `interface LogbookContent { fileName: string; cover: CoverPage; pages: RecordPage[]; totalPages: number }`.
  - **`states.ts`**: `export type DownloadStatus = "idle" | "building" | "empty"`.
- [x] T074 [P] [US4] Implementar `src/helpers/getLogbookFileName.ts`: `getLogbookFileName(plate: string): string` devuelve `` `guantera-${plate.replace(/ /g, "")}.pdf` ``.
- [x] T075 [P] [US4] Implementar `src/helpers/wrapText.ts`: `wrapText(text: string, maxWidth: number, measure: (text: string) => number): string[]` (contracts/libreta-pdf.md "Cómo entra 'Qué se hizo'", pasos 2 y 3).
  - Separa por `"\n"` en renglones lógicos. Un renglón lógico vacío da `""`.
  - En cada renglón lógico, recorre las palabras de `split(" ")` y agrega cada una al renglón actual mientras `measure` del candidato sea ≤ `maxWidth`. Si no entra, cierra el renglón actual.
  - Una palabra más ancha que `maxWidth` se corta por caracteres, recorridos por code point.
- [x] T076 [US4] Implementar `src/helpers/buildLogbookContent.ts`: `buildLogbookContent(data: StoredData, todayIso: string): LogbookContent`, puro (RN7, data-model "Logbook").
  - **Portada**: `title: texts.appName`, `subtitle: texts.logbookSubtitle`, `plate: data.plate`, `downloadedOn: texts.downloadedOn(formatDate(todayIso))`, `recordCount: texts.recordCount(n)` y `footer: texts.pageFooter(1, n + 1)`.
  - **Hojas**: una por record de `sortServiceRecords.sortServiceRecordsForLogbook(data.records)`, con:
    - `heading: texts.recordHeading(i + 1)`;
    - `date: formatDate(...)`, `km: formatKm(...)` y `cost: formatCost(...)`;
    - `workDone: record.workDone`;
    - `footer: texts.pageFooter(i + 2, n + 1)`.
  - `fileName: getLogbookFileName(data.plate)` y `totalPages: n + 1`.
  - Depende de T073, T074 y T065.
- [x] T077 [US4] Implementar `src/services/logbookPdfService.ts`, que exporta por defecto el objeto `LogbookPdfService` con `fitWorkDoneText` y `renderLogbookPdf`, con `import { PDFDocument, StandardFonts } from "pdf-lib"` estático (contracts/libreta-pdf.md, research R6 y R15).
  - **`fitWorkDoneText(text, font: PDFFont, maxWidth, maxHeight): { size: number; lines: string[] }`**: prueba desde `LOGBOOK_WORK_DONE_MAX_SIZE` y baja de a `LOGBOOK_WORK_DONE_SIZE_STEP` hasta `LOGBOOK_WORK_DONE_MIN_SIZE`. En cada tamaño calcula `wrapText(text, maxWidth, (t) => font.widthOfTextAtSize(t, size))` y devuelve el primero que cumple `lines.length * size * LOGBOOK_LINE_HEIGHT_FACTOR <= maxHeight`. Si ninguno entra, devuelve el resultado de 7 pt.
  - **`renderLogbookPdf(content: LogbookContent): Promise<Uint8Array>`** arma el documento:
    - `PDFDocument.create({ updateMetadata: false })`;
    - incrusta Helvetica y Helvetica-Bold;
    - agrega cada hoja con `addPage([LOGBOOK_PAGE_WIDTH, LOGBOOK_PAGE_HEIGHT])`;
    - dibuja todo con `page.drawText` en el color por defecto (negro), sin imágenes, líneas ni fondos;
    - devuelve `doc.save()`.
  - **Portada**: cada texto centrado con `x = (LOGBOOK_PAGE_WIDTH - font.widthOfTextAtSize(text, size)) / 2`. Las líneas base son:
    - `title` en Bold 28, y = 400;
    - `subtitle` en Helvetica 16, y = 368;
    - `plate` en Bold 24, y = 320;
    - `downloadedOn` en 12, y = 280;
    - `recordCount` en 12, y = 260.
  - **Hoja de service**: un cursor arranca en `LOGBOOK_CONTENT_TOP`.
    1. `heading` en Bold 18, con la línea base en `cursor - 18`; el cursor baja 32.
    2. Las filas Fecha y Kilometraje: el título (`texts.fieldDate` / `texts.fieldKm`) en Bold 10 en x = 40 y el valor en Helvetica 12 en x = 130, con la línea base en `cursor - 12`; cada fila baja 24.
    3. `texts.fieldWorkDone` en Bold 10, con la línea base en `cursor - 10`; el cursor baja 16.
    4. Los renglones de `fitWorkDoneText(workDone, helvetica, LOGBOOK_CONTENT_WIDTH, LOGBOOK_WORK_DONE_MAX_HEIGHT)` en x = 40. El renglón i tiene la línea base en `cursor - size - i * size * 1.25`; después el cursor baja `lines.length * size * 1.25`.
    5. La fila Costo, igual que Fecha.
  - **Pie de cada hoja**: Helvetica 9, centrado, en y = 28.
  - Depende de T073 y T075.
- [x] T078 [P] [US4] Implementar `src/services/downloadService.ts`, que exporta por defecto el objeto `DownloadService`: `downloadFile(bytes: Uint8Array, fileName: string, mimeType: string): void` (research R14).
  1. `new Blob([new Uint8Array(bytes)], { type: mimeType })`. La copia evita el error de tipo `BlobPart` de TS 5.9.
  2. `URL.createObjectURL`.
  3. Un `<a>` con `href` y `download`, que se agrega a `document.body`, recibe `click()` y se saca con `remove()`.
  4. `setTimeout(() => { URL.revokeObjectURL(url); }, 40_000)`, para que Safari de iOS alcance a abrir la vista previa.
- [x] T079 [US4] Editar `src/pages/HomePage/HomePage.tsx` y `src/pages/HomePage/HomePage.css` para agregar la descarga (contracts/ui.md P2, contracts/libreta-pdf.md "Cómo se arma", R14).
  - **Botón**: `Action id="download-logbook"` `texts.downloadLogbook`, justo después de "Cargar service", con `ariaDisabled={status === "building"}`. Al lado, `<p role="status" id="download-status">`, que muestra `texts.building` si el estado es `"building"`, `texts.emptyList` si es `"empty"` y nada si es `"idle"`.
  - **Estado**: `useState<DownloadStatus>("idle")` y un `useRef(false)` que bloquea los toques repetidos.
  - **Handler async**, pasado como `onClick={() => { void handleDownload(); }}`:
    1. Si el ref está activo, no hace nada.
    2. `const latest = readStoredData()`. Si es `null` o no tiene records, pasa a `"empty"` y termina.
    3. Activa el ref y llama a `flushSync(() => { setStatus("building"); })`.
    4. Espera un pintado con `await new Promise<void>((resolve) => { requestAnimationFrame(() => { setTimeout(resolve, 0); }); })`.
    5. En un `try`: `const content = buildLogbookContent(latest, getToday())`, `const bytes = await renderLogbookPdf(content)` y `downloadFile(bytes, content.fileName, "application/pdf")`.
    6. En el `finally`: desactiva el ref y pasa a `"idle"`.
  - Depende de T076, T077 y T078.

**Checkpoint**: la libreta se descarga con el contenido exacto de RN7, y la lista y la libreta coinciden.

---

## Fase 7: User Story 5 - Corregir o borrar un service (Priority: P3)

**Goal**: editar cualquier dato de un service, con las mismas reglas y mensajes, y eliminarlo después de confirmar.

**Independent Test**: editar y eliminar services y comprobar el resultado en la lista y en una libreta descargada después (V7 en quickstart.md).

### Tests for User Story 5 ⚠️

- [x] T080 [P] [US5] Agregar a `__tests__/components/ServiceRecordItem.test.tsx`:
  - hay botones "Editar" y "Eliminar";
  - el record 3 tiene `toHaveAccessibleDescription("15/03/2026 45.000 km")` en los dos;
  - "Editar" llama a `onEdit`, y "Eliminar" llama a `onDelete` con el `<button>` como argumento.
- [x] T081 [P] [US5] Agregar a `__tests__/pages/ServiceRecordFormPage.test.tsx` un bloque de edición, con `createMockStoredData()` guardado y `<MemoryRouter initialEntries={["/", "/services/3/editar"]} initialIndex={1}>` (User Story 5, contracts/ui.md P3 "Al editar").
  - **Datos iniciales**: el `<h1>` dice "Editar service" y los campos traen "15/03/2026", "45.000", "Rotación de cubiertas" y "$ 0,00". En `/services/1/editar` el costo es "$ 85.000,00" y en `/services/2/editar` está vacío.
  - **Guardar** (CA11): cambiar el kilometraje a 46000 y guardar vuelve a P2, que muestra "46.000 km", y en `localStorage` el record conserva `id: 3`.
  - **Dato inválido**: muestra los mismos mensajes que al cargar y no cambia nada (escenario 2).
  - **Reordenamiento** (CL9): pasar la fecha a "01/01/2020" lo deja último en la lista.
  - **Cancelar** no cambia nada.
  - **Error al guardar** (FR-016): con `setItem` que lanza un error, aparece `storageError` en `role="alert"`, los datos editados siguen escritos y `localStorage` no cambia.
  - **Redirecciones**:
    - `/services/99/editar` y `/services/abc/editar` redirigen a `/`;
    - si mientras se edita otra pestaña borra el record (se reescribe `localStorage` sin el id 3 y se despacha un `StorageEvent`), la pantalla vuelve a `/` (R21).
  - Pasa axe.
- [x] T082 [P] [US5] Agregar a `__tests__/pages/HomePage.test.tsx` un bloque de eliminación, con `createMockStoredData()` (CA12, FR-010).
  - **Abrir**: "Eliminar" en el service de 45.000 km abre el diálogo (`toHaveAttribute("open")`) con "¿Eliminar el service del 15/03/2026 a 45.000 km? No se puede deshacer.".
  - **Cancelar**: el service sigue y el foco vuelve a ese botón "Eliminar".
  - **Confirmar**: el service desaparece de la lista y de `localStorage`, `nextId` sigue en 4 y el foco va al `<h1>`.
  - **Error al guardar**: con `setItem` que lanza un error, aparece `storageError` en `role="alert"` y el service sigue.
  - Pasa axe con el diálogo abierto.

### Implementation for User Story 5

- [x] T083 [US5] Editar `src/pages/ServiceRecordFormPage/ServiceRecordFormPage.tsx`, `ServiceRecordFormPageProps` en `src/types/props.ts` y `src/router/GuanteraRouter.tsx` para el modo editar (contracts/ui.md "Rutas" y P3, R21).
  - **Props**: `{ mode: "new" | "edit" }`.
  - **Rutas**: `/services/nuevo` pasa a usar `mode="new"`, y se agrega `<Route path="/services/:id/editar" element={<ServiceRecordFormPage mode="edit" />} />` como hija de `VehicleRoute`.
  - **Record**: en modo editar, `const record = data?.records.find((r) => r.id === Number(useParams().id))`.
  - **Valores iniciales**, en el inicializador de `useState`: `formatDate(record.date)`, `groupThousands(record.km)`, `record.workDone` y `record.costCents === null ? "" : formatCost(record.costCents)`.
  - **Redirección**: después de todos los hooks, si el modo es editar y no hay `record`, devuelve `<Navigate to="/" replace />`.
  - **Pantalla y guardado**: el `<h1>` dice `texts.formTitleEdit`. Guardar llama a `updateRecord(record.id, value)`, con el mismo manejo de resultados que `addRecord`.
- [x] T084 [US5] Editar `src/components/ServiceRecordItem/ServiceRecordItem.tsx`, `ServiceRecordItem.css` y `ServiceRecordItemProps` en `src/types/props.ts` (contracts/ui.md "Cada service de la lista").
  - **Props nuevas**: `onEdit: () => void` y `onDelete: (opener: HTMLButtonElement) => void`.
  - **Botones**, después del `<dl>`:
    - `Action` `texts.edit` con `ariaDescribedBy={`service-record-${id}-date service-record-${id}-km`}`;
    - `Action` `texts.delete` con el mismo `ariaDescribedBy` y `onClick={(event) => { onDelete(event.currentTarget); }}`.
  - Se hace junto con T085, porque hasta entonces `HomePage` no compila.
- [x] T085 [US5] Editar `src/pages/HomePage/HomePage.tsx` para editar y eliminar services (contracts/ui.md P2 y "Confirmación", CA12).
  - **Editar**: cada `ServiceRecordItem` recibe `onEdit={() => { void navigate(`/services/${record.id}/editar`); }}`.
  - **Abrir la confirmación**: `onDelete` guarda el record en `useState<ServiceRecord | null>` y el botón que la abrió en un ref.
  - **Diálogo**: `<ConfirmDialog id="delete-record-dialog" open={recordToDelete !== null} question={texts.deleteRecordQuestion(formatDate(r.date), formatKm(r.km))} />`.
    - `onCancel` cierra el diálogo y enfoca el botón guardado si sigue `isConnected`, o el `<h1>` si no.
    - `onConfirm` llama a `deleteRecord(r.id)`, cierra el diálogo y, con `ok`, enfoca el `<h1>`. Con `storage`, muestra la alerta.
  - **Alerta**: al final del `<main>` va `<div role="alert">` con `texts.storageError` cuando falla una eliminación. Es el punto 5 del orden del DOM de P2.

**Checkpoint**: los services se pueden editar y eliminar, y la libreta se renumera en la próxima descarga.

---

## Fase 8: User Story 6 - Corregir la patente o eliminar el vehículo (Priority: P3)

**Goal**: corregir la patente sin perder los services, o eliminar el vehículo con todo su historial después de confirmar.

**Independent Test**: con services cargados, corregir la patente a "AC 456 DE" y descargar la libreta (`guantera-AC456DE.pdf`). Después, eliminar el vehículo y comprobar que se vuelve a pedir una patente (V8 en quickstart.md).

### Tests for User Story 6 ⚠️

- [x] T086 [P] [US6] Escribir `__tests__/pages/EditPlatePage.test.tsx`, con `createMockStoredData()` guardado y `<MemoryRouter initialEntries={["/", "/patente/corregir"]} initialIndex={1}><GuanteraProvider><GuanteraRouter /></GuanteraProvider></MemoryRouter>` (User Story 6, contracts/ui.md P4).
  - **Estructura**: el `<h1>` "Corregir patente" tiene el foco y el campo "Patente" trae "AB 123 CD".
  - **Patente válida** (CA17): con "AC 456 DE" y Guardar, `localStorage` guarda `plate: "AC 456 DE"` con los mismos `records` y `nextId`, y se vuelve a P2 con el `<h1>` "AC 456 DE".
  - **Patente inválida** (CL3): con "AB 12 CD", aparece `plateInvalid` y `localStorage` no cambia.
  - **Cancelar** no cambia nada.
  - **Error al guardar**: con `setItem` que lanza un error, aparece `storageError`.
  - **Sin vehículo**, redirige a P1.
  - Pasa axe.
- [x] T087 [P] [US6] Agregar a `__tests__/pages/HomePage.test.tsx` (CA18, RF2, FR-004).
  - **Corregir patente**: el botón lleva a `/patente/corregir`, con una ruta de prueba.
  - **Eliminar vehículo**: el botón abre el diálogo con "¿Eliminar el vehículo AB 123 CD y todos sus services? No se puede deshacer. Si querés una copia, descargá la libreta antes.".
    - Con Cancelar no cambia nada y el foco vuelve al botón.
    - Con Eliminar se borra la clave `guantera`.
    - Con `removeItem` que lanza un error, aparece `storageError` y los datos siguen.
  - **RF2**: con `createMockEmptyStoredData()`, los botones de la pantalla son exactamente "Cargar service", "Descargar libreta", "Corregir patente" y "Eliminar vehículo", en ese orden. Esto supone US4 ya hecha.
  - Agregar a `__tests__/router/GuanteraRouter.test.tsx`: después de confirmar "Eliminar vehículo", se ve P1 (CA18).

### Implementation for User Story 6

- [x] T088 [US6] Implementar `src/pages/EditPlatePage/EditPlatePage.tsx` y `src/pages/EditPlatePage/EditPlatePage.css` (contracts/ui.md P4, FR-003).
  - **Estructura**: `<main>`, `<h1 ref tabIndex={-1}>{texts.editPlate}</h1>` (enfocado al montar) y `<form noValidate>` con:
    - `TextField id="edit-plate"`, que arranca con `data.plate` y tiene los mismos atributos que en P1;
    - `Action type="submit"` `texts.save` y `Action` `texts.cancel`, que llama a `goBack`;
    - `<div role="alert">` con `texts.storageError` cuando corresponde.
  - **Guardar** llama a `parsePlate`.
    - Si falla, muestra `texts.plateInvalid`, enfoca el campo y no escribe nada.
    - Si pasa, llama a `updatePlate(value)`. Con `ok`, `goBack()`. Con `notFound`, `goHome()`. Con `storage`, muestra la alerta.
  - `goBack` y `goHome` salen de `useRouter()`.
- [x] T089 [US6] Editar `src/router/GuanteraRouter.tsx` para agregar `<Route path="/patente/corregir" element={<EditPlatePage />} />` como hija de `VehicleRoute`.
- [x] T090 [US6] Editar `src/pages/HomePage/HomePage.tsx` (contracts/ui.md P2, FR-004).
  - **Botones**, después de "Descargar libreta" y en este orden:
    - `Action id="edit-plate"` `texts.editPlate`, que hace `void navigate("/patente/corregir")`;
    - `Action id="delete-vehicle"` `texts.deleteVehicle`, que abre `<ConfirmDialog id="delete-vehicle-dialog" question={texts.deleteVehicleQuestion(data.plate)} />`.
  - **Diálogo**:
    - `onCancel` lo cierra y devuelve el foco al botón;
    - `onConfirm` llama a `deleteVehicle()`. Con `ok`, `RootRoute` pasa a P1 y enfoca su `<h1>`. Con `storage`, cierra el diálogo y muestra la alerta.
  - Si la región `role="alert"` de T085 todavía no existe porque US5 no se hizo, se agrega como describe T085.

**Checkpoint**: las seis historias funcionan, cada una por su cuenta.

---

## Fase 9: Polish y temas transversales

**Propósito**: revisiones que tocan varias historias y la validación completa de quickstart.md.

- [x] T091 [P] Revisar todos los `src/**/*.css` (R18, FR-018, FR-020, SC-005):
  - unidades en `rem`, sin `height` fijas ni anchos en `px` (salvo `.visually-hidden` y los bordes);
  - botones y campos de 2,75 rem (44 px) o más;
  - `overflow-wrap: anywhere` en los textos largos;
  - nada que tape el contorno de `:focus-visible`;
  - el formulario y la lista sin scroll de costado a 320 px con la letra al 200 %. Se prueba en Chrome DevTools, modo dispositivo, con 320 px de ancho y el zoom del navegador al 200 %.
- [x] T092 [P] Buscar restos del boilerplate con `grep -rniE "boilerplate|template|rajdhani|msw|undici|envs|counter|jsonplaceholder" src __tests__ index.html vite.config.ts jest.config.js eslint.config.js nginx.conf package.json *.docker-compose.yml .github/workflows/ci.yml`. No tiene que aparecer nada; si aparece, se saca.
- [x] T093 Correr los controles automáticos de quickstart.md y corregir hasta que todos pasen: `npm run lint` (sin errores), `npm run type-check`, `npm test`, `npm run test:coverage` (70 % o más en branches, functions, lines y statements) y `npm run build`. Anotar el peso con gzip de `dist/assets/*.js` (`gzip -c dist/assets/*.js | wc -c`) para compararlo con los unos 300 KB del plan.
- [x] T094 Correr localmente los tres `grep` del paso de comentarios de `.github/workflows/ci.yml` (T012) y comprobar que no encuentran nada en `src/**/*.css`, `index.html`, `nginx.conf`, los Dockerfiles, los YAML, `.gitignore`, `.dockerignore`, `.editorconfig` ni `.husky/pre-commit` (principio 6).
- [x] T095 Validar la imagen de producción (V10 en quickstart.md, la parte automatizable).
  1. `docker compose -f prod.docker-compose.yml up --build -d`; el healthcheck tiene que quedar `healthy`.
  2. `curl -sI http://localhost:3000/` muestra el header `Content-Security-Policy` exacto de T010, con `connect-src 'none'`, y `X-Content-Type-Options: nosniff`.
  3. `curl -sI` de un `/assets/*.js` de `dist/` muestra los mismos headers y `Cache-Control: public, max-age=31536000, immutable`.
  4. `docker compose -f prod.docker-compose.yml down`.
- [ ] T096 (Manual, lo hace el dueño) Hacer V1 a V9 de `specs/001-libreta-services/quickstart.md`, en el celular de referencia y en la computadora (SC-003, SC-004).
- [ ] T097 (Manual, lo hace el dueño) Hacer V10 de `specs/001-libreta-services/quickstart.md`: con la imagen Docker, el panel Red de DevTools no muestra ningún pedido después de abrir, y la consola no muestra violaciones de la CSP (FR-015).
- [ ] T098 (Manual, lo hace el dueño) Hacer V11 de `specs/001-libreta-services/quickstart.md` en un Galaxy A14 o un Moto G23 con Chrome: cargar un service en menos de 1 minuto (SC-001) y descargar la libreta de 100 services en menos de 10 s (SC-002).
- [ ] T099 (Manual, lo hace el dueño) Hacer V12 de `specs/001-libreta-services/quickstart.md`: teclado, TalkBack, VoiceOver, letra al 200 %, 320 px y Lighthouse (FR-020, SC-005, SC-008).
- [ ] T100 (Manual, lo hace el dueño) Hacer V13 y V14 de `specs/001-libreta-services/quickstart.md`: abrir la libreta sin Guantera en otro dispositivo (SC-007), y repetir V2, V5 y V9(a) en Safari de iPhone y de Mac, Firefox y Edge.

**Cierre (2026-11-28)**: el dueño dio por terminada esta spec. T096–T100 no se hicieron acá y pasan a la próxima spec.

- **Ya verificado** por un agente en Chrome de escritorio, con la imagen Docker de producción y sin encontrar errores: V1–V8, V9 (a) y (c), V10 y V12 (a). También el contenido de las libretas con 1, 6, 7 y 100 services, leído con pdf-lib.
- **Pasa a la próxima spec**:
  - V1–V9 en el celular de referencia (T096);
  - V9 (b), y V9 (d) con los datos de sitio bloqueados de verdad, porque solo se simuló con un `setItem` que falla;
  - V11 en el celular de referencia (T098);
  - V12 (b) TalkBack y VoiceOver, (c) con 320 px y el zoom al 200 % en el modo dispositivo de DevTools, incluido el diálogo de confirmación, y (d) Lighthouse (T099);
  - V13: mirar los PDF y abrirlos en otro dispositivo (T100);
  - V14: Safari, Firefox y Edge (T100).

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Setup (Fase 1)**: no depende de nada. T001 → T002 → T003. Después, T004–T014 se pueden hacer en paralelo, y T015 va después de T014.
- **Foundational (Fase 2)**: depende de Setup y **bloquea todas las historias**.
- **US1 (Fase 3)**: depende de Foundational. Es la puerta de entrada: sin patente no hay pantalla principal, así que todas las demás historias la necesitan.
- **US2 (Fase 4)**: depende de US1. Usa `TextField`, `HomePage` y `RootRoute`.
- **US3 (Fase 5)**: depende de US2, porque ordena la lista que arma US2.
- **US4 (Fase 6)**: depende de US2 (los formateadores) y de US3 (`sortServiceRecordsForLogbook`).
- **US5 (Fase 7)**: depende de US2 (el formulario y `ServiceRecordItem`).
- **US6 (Fase 8)**: depende solo de US1 y de Foundational (`ConfirmDialog`). Se puede hacer antes que US2–US5, salvo el test de los cuatro botones exactos de T087, que supone US4.
- **Polish (Fase 9)**: depende de todas las historias.

### Dependencias entre historias

```text
Setup → Foundational → US1 ─┬─► US2 ─┬─► US3 ──► US4
                            │        └─► US5
                            └─► US6
```

### Dentro de cada historia

- Los tests se escriben primero y tienen que fallar.
- Tipos y constantes, después helpers, después componentes, después páginas y por último rutas.
- `src/types/props.ts`, `src/pages/HomePage/HomePage.tsx` y `src/router/GuanteraRouter.tsx` los editan varias tareas. Esas tareas van en secuencia, aunque toquen otros archivos además de esos.

### Parallel Opportunities

- **Setup**: T004–T014.
- **Foundational**: T016–T021, más T024, T026 y T028, que son tests.
- **Cada historia**: todos los tests marcados [P] a la vez.
- **US2**: los helpers T051, T052 y T054, y después T053 y T055, porque son archivos distintos.
- **US4**: T074, T075 y T078.
- **Con US1 terminada**: US6 puede avanzar en paralelo con US2, si hay más de una persona.

---

## Parallel Example: User Story 1

```bash
Task: "T031 [US1] Tests de parsePlate en __tests__/helpers/parsePlate.test.ts"
Task: "T032 [US1] Tests de TextField en __tests__/components/TextField.test.tsx"
Task: "T033 [US1] Tests de PlatePage en __tests__/pages/PlatePage.test.tsx"
Task: "T034 [US1] Tests de HomePage en __tests__/pages/HomePage.test.tsx"
Task: "T035 [US1] Tests del router en __tests__/router/GuanteraRouter.test.tsx"
```

## Parallel Example: User Story 2

```bash
Task: "T041 [US2] Tests de fecha en __tests__/helpers/{getToday,parseDate,formatDate}.test.ts"
Task: "T042 [US2] Tests de kilometraje en __tests__/helpers/{groupThousands,parseKm,formatKm}.test.ts"
Task: "T043 [US2] Tests de costo en __tests__/helpers/{parseCost,formatCost}.test.ts"
Task: "T044 [US2] Tests de Qué se hizo en __tests__/helpers/{normalizeWorkDone,workDoneLimits,validateWorkDone}.test.ts"

Task: "T051 [US2] Helpers de fecha en src/helpers/{getToday,parseDate,formatDate}.ts"
Task: "T052 [US2] Helpers de kilometraje en src/helpers/{groupThousands,parseKm,formatKm}.ts"
Task: "T054 [US2] Conjunto admitido en src/constants/supportedCharacters.ts"
```

## Parallel Example: User Story 4

```bash
Task: "T067 [US4] Tests en __tests__/helpers/getLogbookFileName.test.ts"
Task: "T068 [US4] Tests en __tests__/helpers/buildLogbookContent.test.ts"
Task: "T069 [US4] Tests en __tests__/helpers/wrapText.test.ts"
Task: "T070 [US4] Tests en __tests__/services/logbookPdfService.test.ts"
Task: "T071 [US4] Tests en __tests__/services/downloadService.test.ts"

Task: "T074 [US4] src/helpers/getLogbookFileName.ts"
Task: "T075 [US4] src/helpers/wrapText.ts"
Task: "T078 [US4] src/services/downloadService.ts"
```

## Parallel Example: User Stories 5 y 6

```bash
Task: "T080 [US5] Tests de botones en __tests__/components/ServiceRecordItem.test.tsx"
Task: "T081 [US5] Tests de edición en __tests__/pages/ServiceRecordFormPage.test.tsx"
Task: "T086 [US6] Tests en __tests__/pages/EditPlatePage.test.tsx"
```

---

## Implementation Strategy

### MVP primero (US1 + US2)

La spec dice que US1 y US2 juntas forman el producto mínimo.

1. Fase 1: Setup.
2. Fase 2: Foundational, que bloquea todo.
3. Fase 3: US1. **Parar y validar** V1.
4. Fase 4: US2. **Parar y validar** V2 y V3.
5. Si anda, se puede publicar con Docker: ya se cargan services y quedan guardados.

### Entrega incremental

1. Setup + Foundational: la base está lista.
2. US1 + US2: se valida y se publica (MVP).
3. US3: la lista queda ordenada. Se valida V4.
4. US4: la libreta en PDF. Se validan V5, V6 y V11. Es lo que reemplaza a la libreta de papel.
5. US5: editar y eliminar services. Se valida V7.
6. US6: corregir la patente y eliminar el vehículo. Se valida V8.
7. Polish: T091–T095 automáticos y T096–T100 manuales.

### Con más de una persona

Con Foundational y US1 terminadas:

- A hace US2 → US3 → US4;
- B hace US6 y, cuando US2 esté lista, US5.

---

## Notes

- Las tareas marcadas [P] tocan archivos distintos y no dependen de tareas sin terminar.
- La etiqueta [USn] relaciona la tarea con su historia de spec.md.
- Cada historia se puede probar sola en su checkpoint.
- Hay que comprobar que los tests fallan antes de implementar.
- Las tareas T096–T100 no las puede hacer un agente: necesitan celulares reales, lectores de pantalla y Safari.
- El dueño commitea a mano después de revisar. Ninguna tarea commitea.
- **Cuándo parar y preguntar** (principio 3):
  - si un texto, una regla o un comportamiento no está en spec.md, data-model.md o contracts/;
  - si el test de caracteres de T070 falla para algún carácter admitido.
