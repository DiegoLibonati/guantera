# Implementation Plan: Guantera v1 — Libreta de services

**Branch**: `001-libreta-services` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-libreta-services/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Con Guantera, el dueño de un vehículo registra la patente, carga sus services (fecha, kilometraje, qué se hizo y costo opcional) y descarga una libreta en PDF A5 con todo el historial.

**Enfoque técnico**: es una SPA sin backend, con React 19 + TypeScript + Vite, armada a partir del boilerplate del dueño (`DiegoLibonati/react-vite-boilerplate`).

- **Datos**: se guardan en `localStorage` del navegador, en una sola clave JSON. Cada cambio lee lo último guardado antes de escribir, y el evento `storage` actualiza las demás pestañas.
- **Libreta**: se arma en el dispositivo con pdf-lib y las fuentes estándar Helvetica. El texto de cada service entra en su hoja porque la letra se achica hasta que entra.
- **Formatos y validación**: helpers propios, deterministas, que implementan RN1–RN7 al pie de la letra.
- **Publicación**: la imagen Docker con nginx del boilerplate, en el servidor del dueño. La CSP bloquea cualquier pedido de red desde la página (FR-015).

**Cambio en la spec durante este plan**: el dueño decidió que "Qué se hizo" rechace al guardar los emojis y los símbolos que la libreta no puede dibujar. Se agregaron la aclaración, una regla en RN4, CL27, el escenario 12 de la User Story 2 y el texto en "Textos de la interfaz".

## Technical Context

**Language/Version**: TypeScript 5.9 (strict, con la configuración del boilerplate) y React 19.3. Node.js 22 LTS para el tooling y el build.

**Primary Dependencies**:

- Runtime: `react`, `react-dom`, `react-router` 7 (`HashRouter`), `pdf-lib` 1.17.1.
- Build: Vite 7 con `@vitejs/plugin-react` 5.
- Calidad: ESLint 9, typescript-eslint 8, Prettier 3, Husky 9 y lint-staged 15.

Versiones y motivos en [research R2](./research.md#r2-versiones).

**Storage**: `localStorage`, con la clave `guantera` y un JSON `{ plate, records, nextId }` ([contracts/storage.md](./contracts/storage.md)).

**Testing**: Jest 30, ts-jest 29, jest-environment-jsdom 30, Testing Library (react 16, user-event 14, jest-dom 6) y jest-axe 11. Los tests van en `__tests__/`, como espejo de `src/`, con cobertura del 70 % o más. Las validaciones manuales están en [quickstart.md](./quickstart.md).

**Target Platform**: Chrome, Safari (iOS y macOS), Firefox y Edge de los últimos 2 años, en celular desde 320 px de ancho y en computadora. Se sirve como sitio estático con nginx en Docker, en el servidor del dueño y con HTTPS desde su proxy inverso.

**Project Type**: aplicación web de una sola página, sin backend.

**Performance Goals**: cargar un service en menos de 1 minuto (SC-001) y descargar una libreta de 100 services en menos de 10 s (SC-002), las dos cosas en un Galaxy A14 o un Moto G23 con Chrome. El bundle inicial pesa unos 300 KB con gzip, incluido pdf-lib.

**Constraints**:

- Ningún dato sale del dispositivo (FR-015): sin pedidos de red, con la CSP `connect-src 'none'` y sin recursos de terceros.
- No funciona sin conexión.
- Cumple WCAG 2.2 AA (FR-020).
- Usa solo los textos exactos de la spec, en español de Argentina (FR-019).
- El código no lleva comentarios ni secretos (principio 6).
- La libreta tiene exactamente una hoja por service más la portada (RN7).

**Scale/Scope**: un vehículo por navegador, con cientos de services: 100 ocupan unos 70 KB. Son 4 pantallas y 2 confirmaciones.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio                                 | Cómo lo cumple el plan                                                                                                                                                                                                                                                                                                                                                                                                | Antes de Phase 0       | Después de Phase 1     |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------- |
| **1. Lo más simple que cumpla la spec**   | Sin backend, sin base de datos y sin biblioteca de estado: una clave de `localStorage` y Context. pdf-lib con fuentes estándar, sin incrustar tipografías. Formatos con helpers propios de pocas líneas. Se sacan del boilerplate MSW, las variables de entorno, ErrorBoundary, PWA, Google Fonts, `manualChunks` y las páginas de ejemplo (research R3). Dos complejidades están justificadas en Complexity Tracking | ✅ (con justificación) | ✅ (con justificación) |
| **2. Español de Argentina**               | Todos los textos están en `src/constants/texts.ts`, copiados de la spec ([contracts/ui.md](./contracts/ui.md#textos)). `$ 1.234,56`, `45.000 km` y `DD/MM/AAAA` se arman con helpers propios, no con `Intl` (research R8). Los campos son de texto para no depender del formato del idioma del sistema (research R9). Las rutas van en español, con `lang="es-AR"`. Se sacan del boilerplate los textos en inglés     | ✅                     | ✅                     |
| **3. Cero alcance fantasma**              | Solo se construye lo que pide la spec. La ambigüedad de los emojis se le preguntó al dueño y quedó escrita en la spec antes de diseñar. Las decisiones que la spec no dice explícitamente salen de requisitos existentes y están documentadas: Atrás equivale a Cancelar, por FR-007 y CL12 (research R12), y el caso de dos pestañas, por FR-017 (research R21)                                                      | ✅                     | ✅                     |
| **4. Verificable sin leer código**        | [quickstart.md](./quickstart.md) relaciona cada SC, CA y CL con una comprobación en la app (V1–V14). FR-015 se comprueba en el panel Red y con el header CSP (V10), como pedía el checklist de la spec                                                                                                                                                                                                                | ✅                     | ✅                     |
| **5. Respeto por los datos del usuario**  | Solo se guardan la patente y los cuatro datos de RF5. No hay cuentas, red ni analíticas, y todo queda en el navegador del dispositivo, que es el usuario según la constitución 1.1.0. La CSP bloquea los pedidos y ESLint prohíbe las APIs de red (research R16). No hay pagos                                                                                                                                        | ✅                     | ✅                     |
| **6. Código sin comentarios ni secretos** | Una regla local de ESLint rechaza cualquier comentario en JS y TS, y un paso de CI con `grep` revisa CSS, HTML, nginx, Dockerfiles, YAML y los archivos de configuración del repo (research R20). Se sacan los comentarios del boilerplate. Guantera no tiene claves ni `.env`                                                                                                                                        | ✅                     | ✅                     |

**Resultado**: pasa en los dos momentos. No hay violaciones sin justificar.

## Project Structure

### Documentation (this feature)

```text
specs/001-libreta-services/
├── spec.md              # Spec (actualizada en este plan: RN4, CL27, US2 escenario 12)
├── plan.md              # Este archivo
├── research.md          # Phase 0: decisiones R1–R21
├── data-model.md        # Phase 1: entidades, gramáticas de validación, orden y estados
├── quickstart.md        # Phase 1: controles automáticos y escenarios V1–V14
├── contracts/
│   ├── ui.md            # Pantallas, rutas, textos y accesibilidad
│   ├── storage.md       # Formato y operaciones de localStorage
│   └── libreta-pdf.md   # Contenido, geometría y ajuste de la libreta
├── checklists/
│   └── requirements.md  # Checklist de la spec
└── tasks.md             # Phase 2 (/speckit-tasks; no lo crea /speckit-plan)
```

### Source Code (repository root)

Sigue la estructura del boilerplate. Cada página y cada componente tiene su carpeta con un `.tsx` y un `.css`.

```text
.
├── .github/workflows/ci.yml       # lint (con los grep de comentarios), type-check, test con cobertura, build y build de Docker
├── .husky/pre-commit              # npx lint-staged
├── .dockerignore  .editorconfig  .gitignore  .npmrc  .nvmrc  .prettierignore  .prettierrc
├── Dockerfile.development  Dockerfile.production
├── dev.docker-compose.yml  prod.docker-compose.yml
├── nginx.conf                     # CSP y headers de seguridad en cada location, sin proxy
├── eslint.config.js               # Config del boilerplate + regla sin comentarios + prohibición de APIs de red
├── jest.config.js                 # Sin MSW ni undici
├── tsconfig.json  tsconfig.base.json  tsconfig.app.json  tsconfig.test.json
├── vite.config.ts                 # Sin proxy, sin manualChunks, modulePreload.polyfill: false
├── index.html                     # lang="es-AR", <title>Guantera</title>, favicon, sin recursos de terceros
├── package.json
├── public/
│   └── favicon.ico
├── src/
│   ├── index.tsx
│   ├── App.tsx                    # HashRouter + GuanteraProvider + GuanteraRouter
│   ├── index.css
│   ├── styles/global.css
│   ├── router/
│   │   ├── GuanteraRouter.tsx     # Rutas de contracts/ui.md
│   │   ├── RootRoute.tsx          # "#/": P1 o P2 según haya vehículo
│   │   └── VehicleRoute.tsx       # Guarda: sin vehículo, redirige a "#/"
│   ├── pages/
│   │   ├── PlatePage/             # P1 Patente
│   │   ├── HomePage/              # P2 Principal: aviso, acciones, lista, descarga
│   │   ├── ServiceRecordFormPage/ # P3 Cargar o editar service
│   │   └── EditPlatePage/         # P4 Corregir patente
│   ├── components/
│   │   ├── Action/                # Botón (adaptado del boilerplate)
│   │   ├── TextField/             # label + input + ayuda + error
│   │   ├── WorkDoneField/         # textarea con los límites de RN4 y mensajes en vivo
│   │   ├── ServiceRecordItem/     # Un service de la lista (<dl> + Editar/Eliminar)
│   │   └── ConfirmDialog/         # <dialog> con Eliminar/Cancelar
│   ├── contexts/GuanteraContext/
│   │   ├── GuanteraContext.tsx
│   │   └── GuanteraProvider.tsx   # Estado, acciones de contracts/storage.md y evento storage
│   ├── hooks/
│   │   ├── useGuanteraContext.tsx
│   │   └── useRouter.tsx          # goBack (navigate(-1) o "/" con replace) y goHome (research R12)
│   ├── helpers/
│   │   ├── parsePlate.ts
│   │   ├── parseDate.ts  formatDate.ts  getToday.ts
│   │   ├── groupThousands.ts  parseKm.ts  formatKm.ts
│   │   ├── parseCost.ts  formatCost.ts
│   │   ├── isSupportedCodePoint.ts  normalizeWorkDone.ts  workDoneLimits.ts  validateWorkDone.ts
│   │   ├── validateServiceRecordForm.ts
│   │   ├── sortServiceRecords.ts
│   │   ├── wrapText.ts            # Corte por palabras y caracteres, con una función que mide el ancho
│   │   ├── buildLogbookContent.ts
│   │   └── getLogbookFileName.ts
│   ├── services/
│   │   ├── storageService.ts      # StorageService: readStoredData / writeStoredData / removeStoredData
│   │   ├── logbookPdfService.ts   # LogbookPdfService: contenido → Uint8Array con pdf-lib, con ajuste del tamaño de letra
│   │   └── downloadService.ts     # DownloadService: Blob + <a download>
│   ├── constants/
│   │   ├── texts.ts               # Todos los textos de la spec
│   │   ├── vars.ts                # STORAGE_KEY, límites, geometría de la libreta
│   │   └── supportedCharacters.ts # Conjunto WinAnsi de RN4
│   └── types/
│       └── app.ts  props.ts  states.ts  contexts.ts  hooks.ts
└── __tests__/
    ├── jest.setup.ts              # jest-dom, jest-axe, simulación de <dialog> y de URL.createObjectURL
    ├── jest.polyfills.ts          # TextEncoder / TextDecoder
    ├── __mocks__/                 # style.mock.ts, file.mock.ts, storedData.mock.ts
    ├── constants/  helpers/  services/  contexts/  router/  components/  pages/
```

**Structure Decision**: un solo proyecto web en la raíz del repo, con la estructura del boilerplate. No hay backend, así que no hacen falta `frontend/` ni `backend/`. Las capas son las del boilerplate:

- `pages/` orquesta;
- `components/` solo presenta;
- `helpers/` tiene funciones puras con todas las reglas de negocio;
- `services/` hace la E/S con `localStorage`, el PDF y la descarga;
- `contexts/` guarda el estado compartido.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation                                                                             | Why Needed                                                                                                                  | Simpler Alternative Rejected Because                                                                                                                                                         |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React 19 + React Router 7 como framework de UI (principio 1)                          | El dueño lo eligió explícitamente para seguir su boilerplate: estructura, tests, lint, Docker y CI que ya conoce y mantiene | TypeScript sin framework era más simple en dependencias y fue la recomendación inicial. El dueño prefirió su stack conocido, y la diferencia es de unos 80 KB con gzip, sin efecto en SC-001 |
| Algoritmo propio para cortar renglones y achicar la letra en la libreta (principio 1) | RN7 exige una hoja por service, con "Qué se hizo" completo aunque tenga 500 caracteres y 20 renglones                       | Con un tamaño fijo, un texto común sale innecesariamente chico, o el peor caso no entra. Si la biblioteca maqueta sola (pdfmake), el texto pasa a otra hoja                                  |
