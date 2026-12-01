# Implementation Plan: Guantera v4 — Diseño, búsqueda y último service

**Branch**: `004-diseno-busqueda` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/004-diseno-busqueda/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

v4 le da a toda la aplicación el estilo de una libreta de papel (colores, Inter y Barlow Semi Condensed, cinco tipos de botón, campos con pista fija, tarjetas, ventanas, avisos y tarjetas grises mientras carga), con pantallas para celular, tablet y computadora. Suma la búsqueda en "Qué se hizo" y el filtro por año en los services, y el último service de cada vehículo en "Mis vehículos" y en su pantalla. La libreta cambia de tipografías y colores, no de contenido. Los datos y las reglas no cambian.

**Enfoque técnico**: casi todo es del client; el server cambia una sentencia.

- **Base visual**: variables CSS por uso con los valores de RN1–RN4 y RN11, raíz al `100%` y cortes en `em` ([research R1](./research.md#r1-base-visual-variables-medidas-y-modo-claro-rn1rn4-cl26)). Inter recortada a WinAnsi + "←" y Barlow Semi Condensed Bold a lo que lleva una patente y "Guantera" (aclaración del dueño del 2026-12-01, que reemplazó a Newsreader), servidas por Guantera como WOFF2, con la CSP en `font-src 'self'` (R2). Íconos de `lucide-react` (R4).
- **Componentes**: `Action` con los cinco tipos de RN5, campos con línea de pista o error, `DateField` que abre el calendario del dispositivo en pantallas táctiles y mantiene DD/MM/AAAA (R6), y los componentes nuevos de [contracts/ui.md](./contracts/ui.md#componentes): `AppHeader`, `AuthCard`, `Window`, `StateCard`, `SkeletonList`, `Toast`, `VehicleCard` y `ServiceRecordFilters`.
- **Ventanas**: siguen con su dirección, pero anidadas bajo la pantalla que tapan y dibujadas en un `<dialog>` modal (R7). Las confirmaciones agregan una entrada al historial para que Atrás las cierre (R8). "← Mis vehículos" pasa a ser un enlace a `#/`, y los mensajes fijos salen del estado de la dirección: así se corrige el bug de T076 de v3 (R9).
- **Avisos**: un `NoticeContext` nuevo con el aviso de 3 s y los mensajes fijos de FR-016 (R10).
- **Búsqueda y filtro**: en el client, sobre los services que ya están en pantalla, con un helper puro sin `Intl` (R14).
- **Último service**: `GET /api/me` suma `lastRecord` en la misma sentencia, sin migración ni índice nuevo ([contracts/api.md](./contracts/api.md)). La pantalla del vehículo lo calcula con sus services (R15).
- **Libreta**: `@pdf-lib/fontkit` y las TTF importadas con `?inline` en el chunk que ya se carga aparte, con títulos en azul patente y la patente como chapa (R3). El [contrato de la libreta](../001-libreta-services/contracts/libreta-pdf.md) queda actualizado.
- **Verificaciones pendientes de v3**: T077–T089 se hacen sobre v4, con la guía de [quickstart.md](./quickstart.md#verificaciones-que-vienen-de-003).

Al planificar se le preguntaron al dueño tres puntos que la spec no resolvía (el subrayado de "Guantera", la flecha y la cruz de los campos, y la letra raíz). Las respuestas quedaron en Clarifications de la spec y en RN1, RN2 y RN6.

## Technical Context

**Language/Version**: sin cambios. Client: TypeScript 5.9 y React 19 sobre Node.js 22. Server: TypeScript 5.9 strict con ESM sobre Node.js 24.

**Primary Dependencies**:

- **Client**: `react`, `react-dom`, `react-router` y `pdf-lib`, más dos nuevas: `@pdf-lib/fontkit` 1.1.1 (MIT, para incluir tipografías en la libreta) y `lucide-react` (ISC, íconos de línea). Las dos se justifican en Complexity Tracking.
- **Server**: sin dependencias nuevas.
- **Herramienta de una sola vez**: `pyftsubset` de fontTools, para recortar las tipografías antes de agregarlas al repo (research R2). No entra en el build.

**Storage**: PostgreSQL 18 sin cambios: no hay migración. El último service se deriva en la sentencia de `GET /api/me` ([data-model.md](./data-model.md#último-service)).

**Testing**:

- **Client**: Jest + Testing Library + jest-axe. Suma un `matchMedia` de prueba y un transform que da las TTF reales a los tests de la libreta ([research R20](./research.md#r20-pruebas)).
- **Server**: Jest con `app.inject()` contra PostgreSQL real: `lastRecord` con los desempates de RN12 y la misma cantidad de consultas que en v3.
- **Carga**: k6 con el perfil de v3 y un chequeo de `lastRecord`.
- **Cobertura**: 70 % o más en los dos paquetes.
- **Manual**: [quickstart.md](./quickstart.md), V1–V14 y las verificaciones que vienen de 003.

**Target Platform**: sin cambios. Los navegadores de v1 (Chrome, Safari, Firefox y Edge de los últimos 2 años, en celular y computadora), y Linux con Docker Compose en los servidores del dueño. Todo lo que usa el plan (`<dialog>`, `:has()`, `dvh`, `\p{M}`) está en esas versiones.

**Project Type**: aplicación web con una SPA (client) y una API REST JSON (server) en el mismo origen.

**Performance Goals** (RN17, SC-002, SC-003, SC-009):

- Búsqueda y filtro con 100 services: resultados en menos de 1 s mientras se escribe, en el celular de referencia.
- "Mis vehículos" en menos de 1 s con 20 vehículos de 100 services, con el último service de cada uno, y la prueba de 1.000 dueños con los umbrales de v3.
- La libreta de 100 services en menos de 3 s, con las tipografías incluidas.
- `GET /api/me` sigue con 1 sentencia además de la sesión.

**Constraints**:

- Ningún color fuera de RN1, ninguna distancia fuera de RN4 y transiciones de 200 ms o menos (RN11).
- Tipografías servidas por Guantera, sin terceros, con la CSP `font-src 'self'` (FR-021).
- Sin N+1 y una cantidad fija de sentencias por endpoint (CLAUDE.md).
- Solo `apiService.ts` usa `fetch`: las TTF de la libreta llegan con `?inline` (research R3).
- La libreta acepta solo caracteres WinAnsi (RN4 de v1): las tipografías se recortan a ese juego.
- Textos exactos de la spec, en español de Argentina con voseo; formatos propios, sin `Intl` (FR-019, CLAUDE.md).
- WCAG 2.2 AA, controles de 2,75 rem o más, 320 px y letra al 200 % (FR-019).
- Sin comentarios ni secretos en el código (CLAUDE.md).

**Scale/Scope**:

- **Client**: 12 componentes nuevos y 6 que cambian, 1 que se borra (`SessionBar`); 1 contexto nuevo (`NoticeContext`); 3 hooks y 6 helpers nuevos, 1 hook que se borra (`useArrivalNotice`) y 1 helper que se borra (`formatVehicleItem`); las 13 pantallas cambian de aspecto, y 4 pasan a ser ventanas; 9 archivos de tipografías y 2 licencias.
- **Server**: 1 sentencia (`VehicleDAO.findMe`), 1 esquema, 1 tipo y el script de carga.
- **nginx**: la CSP de los tres bloques.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio (constitución 2.0.0)           | Cómo lo cumple el plan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Antes de Phase 0       | Después de Phase 1     |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------- |
| **1. Lo más simple que cumpla la spec**  | CSS con variables, sin Tailwind ni bibliotecas de componentes. Controles nativos: `<dialog>`, `<select>`, `<input type="date">` e `<input type="search">`. La búsqueda y el filtro corren en el client, sin endpoint nuevo. El último service sale de la sentencia que ya existe, sin migración ni índice. Dos dependencias nuevas, `@pdf-lib/fontkit` (la exige RN16) y `lucide-react` (RN5), justificadas en Complexity Tracking. El contexto de avisos es aparte para no mezclar la interfaz con los datos       | ✅ (con justificación) | ✅ (con justificación) |
| **2. Español de Argentina**              | Los textos nuevos y los que cambian están copiados de la spec en `texts.ts` ([contracts/ui.md](./contracts/ui.md#textos)). La fecha se ve siempre DD/MM/AAAA, también con el calendario del dispositivo en otro idioma (research R6). Los conteos usan `groupThousands`. La búsqueda normaliza con `String.prototype.normalize`, que es ECMAScript y no `Intl`                                                                                                                                                      | ✅                     | ✅                     |
| **3. Cero alcance fantasma**             | Solo lo de la spec. Los tres puntos sin resolver se le preguntaron al dueño y quedaron en la spec. Lo que el plan decide por su cuenta está documentado y sale de requisitos que sí están: el ancho máximo y la chapa (contracts/ui.md), los pesos de cada tipografía en la libreta (research R3), dónde aparece el error de Cerrar sesión (como en v2), que Atrás desde "Mis vehículos" vuelva al vehículo (consecuencia de FR-018, research R9) y la libreta cuando el server ya no tiene services (research R13) | ✅                     | ✅                     |
| **4. Verificable sin leer código**       | [quickstart.md](./quickstart.md) relaciona cada CA, CL, SC y RN con una comprobación en la app (V1–V14): el cuentagotas y Lighthouse para los colores, Rendered Fonts para las tipografías, las fuentes incrustadas en un lector de PDF, el panel Red para FR-021 y el cronómetro en el celular de referencia. Las verificaciones de v3 tienen su forma de hacerse sobre v4                                                                                                                                         | ✅                     | ✅                     |
| **5. Respeto por los datos del usuario** | No se pide ni se guarda ningún dato nuevo. La búsqueda y el filtro viven solo en la pantalla y no se mandan al server. El último service sale de los services que ya existen. Las tipografías las entrega Guantera, así la IP del dueño no llega a terceros (FR-021). `GET /api/me` sigue filtrado por la cuenta de la sesión                                                                                                                                                                                       | ✅                     | ✅                     |

**Convenciones de CLAUDE.md**: se mantienen las capas (`pages/` orquesta, `components/` presenta, `helpers/` reglas puras, `services/` E/S, `contexts/` estado; `routes/` → `controllers/` → `services/` → `daos/`), un `.tsx` + `.css` por componente en su carpeta PascalCase, los objetos exportados por defecto, los helpers con varias funciones como un solo objeto, los tipos solo en `src/types/`, los tests espejo en `__tests__/`, sin comentarios (también en `fonts.css`) y sin secretos. Una convención cambia por decisión del dueño: la raíz pasa de 16 px fijos a `100%` (sigue dando 16 px con la letra normal).

**Resultado**: pasa en los dos momentos. No hay violaciones sin justificar.

## Project Structure

### Documentation (this feature)

```text
specs/004-diseno-busqueda/
├── spec.md              # Spec (este plan sumó tres aclaraciones del dueño)
├── plan.md              # Este archivo
├── research.md          # Phase 0: decisiones R1–R21
├── data-model.md        # Phase 1: último service, búsqueda y filtro, avisos, ventanas, fecha y tipografías
├── quickstart.md        # Phase 1: controles, datos de prueba, escenarios V1–V14 y verificaciones que vienen de 003
├── contracts/
│   ├── api.md           # Cambio sobre la API de v3: lastRecord en GET /api/me
│   └── ui.md            # Sistema visual, componentes, rutas, estado, pantallas, ventanas, textos, foco y accesibilidad
├── checklists/
│   └── requirements.md  # Checklist de la spec
└── tasks.md             # Phase 2 (/speckit-tasks; no lo crea /speckit-plan)
```

Este plan también actualiza [contracts/libreta-pdf.md de v1](../001-libreta-services/contracts/libreta-pdf.md) (tipografías, colores y chapa), como pide Assumptions de la spec. Sigue vigente [contracts/operations.md de v2](../002-cuentas-sincronizacion/contracts/operations.md).

### Source Code (repository root)

Solo lo que cambia. El resto queda como en el [plan de v3](../003-varios-vehiculos/plan.md#source-code-repository-root).

```text
.
├── CLAUDE.md                                   # Paso de mantenimiento al final (ver Fases)
├── specs/README.md                             # Mapa de specs: fila de 004 y notas 001 -> 004, 002 -> 004 y 003 -> 004
├── client/
│   ├── index.html                              # <meta name="color-scheme" content="light">
│   ├── nginx.conf                              # CSP: font-src 'self' en los tres bloques
│   ├── package.json                            # + @pdf-lib/fontkit, + lucide-react
│   ├── jest.config.js                          # Transform de las .ttf?inline
│   ├── src/
│   │   ├── assets/fonts/                       # 5 .woff2, 4 .ttf y las 2 licencias OFL (data-model.md)
│   │   ├── styles/global.css  fonts.css        # Variables de RN1–RN4 y RN11, raíz 100 %, foco, .screen; @font-face
│   │   ├── App.tsx                             # NoticeProvider
│   │   ├── router/
│   │   │   ├── GuanteraRouter.tsx              # Ventanas como rutas hijas de su pantalla
│   │   │   ├── AccountRoute.tsx                # AppHeader, Toast, tarjetas grises por dirección, estado de error
│   │   │   ├── GuestRoute.tsx                  # AuthCard con loading
│   │   │   └── VehicleRoute.tsx                # Esqueleto con la patente conocida, estados, VehiclePage con key
│   │   ├── contexts/
│   │   │   ├── NoticeContext/                  # Nuevo: NoticeContext.tsx y NoticeProvider.tsx
│   │   │   └── GuanteraContext/GuanteraProvider.tsx  # lastRecord; vehículo sin services al descargar
│   │   ├── components/
│   │   │   ├── AppHeader/  AuthCard/  DateField/  Plate/  ScreenAlert/  ServiceRecordFilters/
│   │   │   │   SkeletonList/  StateCard/  Toast/  VehicleCard/  VehicleScreenSkeleton/  Window/          # Nuevos
│   │   │   ├── Action/  ConfirmDialog/  PasswordField/  ServiceRecordItem/  TextField/  WorkDoneField/  # Cambian
│   │   │   └── SessionBar/                     # Se borra
│   │   ├── pages/
│   │   │   ├── MyVehiclesPage/  VehiclePage/   # Orden de FR-003 y FR-004, estados, <Outlet /> para las ventanas
│   │   │   ├── AddVehiclePage/  EditPlatePage/  ServiceRecordFormPage/  DeleteAccountPage/  # Dentro de Window
│   │   │   ├── NotFoundPage/                   # StateCard
│   │   │   └── LoginPage/  SignupPage/  ConfirmEmailPage/  RecoverPasswordPage/  NewPasswordPage/  EmailConfirmationLinkPage/  # AuthCard, FR-007
│   │   ├── hooks/useCoarsePointer.tsx  useConfirmHistory.tsx  useNoticeContext.tsx  # Nuevos
│   │   ├── hooks/useArrivalNotice.tsx          # Se borra
│   │   ├── helpers/filterServiceRecords.ts  formatRecordCount.ts  formatLastRecord.ts  formatFilterCount.ts  formatDeleteVehicleText.ts  toIsoDate.ts  # Nuevos
│   │   ├── helpers/formatVehicleItem.ts        # Se borra
│   │   ├── services/logbookPdfService.ts       # fontkit, TTF, colores y chapa
│   │   ├── constants/texts.ts  vars.ts         # Textos de contracts/ui.md; TOAST_DURATION_MS y valores de la libreta
│   │   └── types/                              # LastRecord, ToastKey, AlertKey, NoticeKey reducido, props y contexto nuevos
│   └── __tests__/                              # Espejo de lo de arriba, matchMedia en jest.setup.ts
└── server/
    ├── src/daos/vehicle.dao.ts                 # findMe con lastRecord
    ├── src/schemas/me.schema.ts                # lastRecord en VehicleSummarySchema
    ├── src/types/app.ts                        # LastRecord
    ├── __tests__/routes/me.route.test.ts       # lastRecord, desempates y consultas
    └── load/load-test.js                       # Chequeo de lastRecord
```

**Structure Decision**: los dos paquetes de v3, `client/` y `server/`, con sus capas. v4 no agrega carpetas de primer nivel: suma `client/src/assets/fonts/` y un contexto, y el resto son componentes nuevos o que cambian. Las páginas que pasan a ser ventanas conservan su nombre y su carpeta: siguen siendo la pantalla de su ruta, ahora dentro de `Window`.

## Fases de implementación

El detalle va en `tasks.md` (`/speckit-tasks`). Cada fase termina con los tests de los dos paquetes en verde, y la app se puede usar en el navegador al final de cada una.

1. **Base**: variables de RN1–RN4 y RN11, raíz `100%` y modo claro (research R1); las tipografías recortadas, `fonts.css` y la CSP (R2); `lucide-react`; los textos de [contracts/ui.md](./contracts/ui.md#textos); los tipos; `NoticeContext`; `matchMedia` y el transform de las TTF en los tests.
2. **API**: `lastRecord` en `GET /api/me`, su esquema y sus tests, con la misma cantidad de consultas; el chequeo en `load-test.js` ([contracts/api.md](./contracts/api.md)).
3. **Componentes**: `Action` con sus tipos, `TextField`, `PasswordField`, `WorkDoneField`, `DateField`, `Plate`, `StateCard`, `SkeletonList`, `Toast`, `ScreenAlert`, `Window`, `ConfirmDialog` con `useConfirmHistory`, `AppHeader`, `AuthCard`, `VehicleCard` y `ServiceRecordItem`, cada uno con sus tests y jest-axe.
4. **User Stories 1 y 2 (P1)**: el marco con sesión, las ventanas anidadas y sus rutas (con el test del bug de T076 primero, research R9), "Mis vehículos" y la pantalla del vehículo en el orden de FR-003 y FR-004, el formulario de service con la fecha de hoy y el calendario, las confirmaciones de RN8 y los botones de peligro, con los avisos y los mensajes fijos de sus ventanas y confirmaciones (cerrarlas con `goBack` obliga a sacarlos del estado de la dirección). Es el producto mínimo de v4.
5. **User Story 3 (P1)**: `filterServiceRecords`, `ServiceRecordFilters`, el estado "Sin resultados" y el contador.
6. **User Stories 4 y 5 (P2)**, una fase cada una en `tasks.md`: el filtro por año con CL3 y el último service en las tarjetas y en la pantalla del vehículo.
7. **User Story 6 (P2)**: la disposición de tablet y computadora, el email en el encabezado, `AuthCard` en las seis pantallas sin sesión, las ventanas centradas y la letra "Grande".
8. **User Story 7 (P3)**: los mensajes fijos hasta la próxima acción, el reemplazo de avisos entre pantallas (CL10), las tarjetas grises en todas las cargas, los estados de RN9, las pantallas "Este enlace ya no sirve" (FR-007) y "reducir el movimiento".
9. **User Story 8 (P3)**: la libreta con `@pdf-lib/fontkit`, colores y chapa; la cobertura de glifos y el peor caso de "Qué se hizo" con Inter; "Preparando libreta…" ([contrato de la libreta](../001-libreta-services/contracts/libreta-pdf.md)).
10. **Polish y cierre**:
    1. Lint, type-check, cobertura de 70 % o más y build en los dos paquetes (con el peso de los chunks), la imagen de producción con la CSP nueva, y un recorrido de un agente en Chrome de escritorio con lo que se pueda probar ahí.
    2. Verificaciones manuales de [quickstart.md](./quickstart.md): V1–V14 y las que vienen de 003 (T077–T089, con las de v2 y v1). Las hace el dueño.
    3. **Mantenimiento**: Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas:
       - `[004]` Sistema visual: los colores de RN1, los espacios de RN4 y la duración de RN11 son variables de `client/src/styles/global.css`; ningún `.css` escribe un valor suelto. Raíz `100%` (16 px con la letra normal) y cortes en `40em` y `64em`.
       - `[004]` Tipografías Inter (recortada a WinAnsi + "←") y Barlow Semi Condensed Bold (solo "Guantera" y la chapa) servidas por Guantera: WOFF2 en la web y TTF en la libreta. CSP `font-src 'self'`.
       - La línea `[001]` de la libreta pasa a decir: pdf-lib con Inter y Barlow Semi Condensed incluidas (`@pdf-lib/fontkit`, TTF con `?inline`) desde `[004]`; siguen solo los caracteres WinAnsi.
       - `[004]` Botones con `Action` y su `variant` (los cinco tipos de RN5); íconos solo de `lucide-react`, con `aria-hidden`.
       - `[004]` Las ventanas tienen dirección propia y son rutas hijas de su pantalla, dentro de `Window` (`<dialog>`); se cierran con `goBack`. Las confirmaciones agregan una entrada al historial (`useConfirmHistory`).
       - `[004]` Avisos y mensajes fijos en `NoticeContext`, nunca en el estado de la dirección. "← Mis vehículos" es un enlace a `#/`.
       - `[004]` `GET /api/me` trae `lastRecord` de cada vehículo en la misma sentencia. La búsqueda y el filtro corren en el client (`filterServiceRecords`).

       En ese mismo paso, actualizar `specs/README.md`: la fila de 004 (número, nombre, qué aporta, estado y rama), las filas de 001, 002 y 003 si cambia su estado, las notas `001 -> 004`, `002 -> 004` y `003 -> 004`, y el fuera de alcance acumulado.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Siguen vigentes las justificaciones de v1, v2 y v3 (ver el [plan de v3](../003-varios-vehiculos/plan.md#complexity-tracking)).

| Violation                                                       | Why Needed                                                                                                                                                                                                          | Simpler Alternative Rejected Because                                                                                                                                                                                                                             |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dependencia nueva `@pdf-lib/fontkit` (principio 1; research R3) | RN16 pide las tipografías incluidas en el PDF. pdf-lib solo incluye tipografías propias con fontkit registrado. Es del mismo autor, depende solo de `pako` y va en el chunk de la libreta, fuera del bundle inicial | Seguir con Helvetica estándar no cumple RN16. Otra biblioteca de PDF cambia lo que funciona desde v1 y también necesitaría leer TTF. Dibujar el texto como trazos (sin tipografía) haría el PDF pesado y sin texto seleccionable                                 |
| Dependencia nueva `lucide-react` (principio 1; research R4)     | RN5 pide íconos de línea del mismo estilo en diez lugares. Lucide es un juego hecho así; se importan solo los que se usan (unos cientos de bytes cada uno)                                                          | Dibujar los íconos a mano exige diseñarlos para que se vean del mismo estilo. Copiar los trazos de Lucide obliga a llevar su licencia en cada archivo, y el repo no admite comentarios. Una tipografía de íconos es otra descarga y, si falla, muestra cuadrados |
