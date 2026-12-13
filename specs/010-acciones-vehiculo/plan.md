# Implementation Plan: Guantera v10 — Barra de acciones del vehículo

**Branch**: `010-acciones-vehiculo` | **Date**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/010-acciones-vehiculo/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

v10 junta todas las acciones de la pantalla de un vehículo en una sola barra, entre la tarjeta del kilometraje y la búsqueda:

- "Agregar service", "Actualizar kilometraje" y "Descargar libreta", a la vista;
- "Más acciones", un botón con solo un ícono que abre un menú con "Corregir patente" y "Eliminar vehículo".

La tarjeta del kilometraje pierde su botón, y al final de la pantalla no queda ninguna acción. En la computadora la barra va en una fila. En el celular y la tablet va en dos, y en el celular con textos cortos ("Kilometraje", "Libreta"). Cada acción hace lo mismo que en v9.

**Enfoque técnico**: solo cambia el client. No hay migraciones, endpoints, cambios en el server ni dependencias nuevas.

- **Menús** (R1, R4): la lógica del menú de la cuenta pasa a un hook genérico, `useMenuButton`: historial, toque afuera, teclado y foco. Su aspecto pasa a un componente `Menu`, con las variables `--menu-*`. El menú de la cuenta los usa sin cambiar nada de lo que se ve, y el nuevo `VehicleMenu` también. Así funcionan y se ven igual, y nunca hay dos abiertos (CL4).
- **Elegir una opción** (R2): pone el foco en "Más acciones", cierra el menú, quita su paso del historial y después abre la ventana o la confirmación de siempre. El historial queda como en v9.
- **Arriba o abajo** (R3): `placeMenu`, un helper puro como `placeTooltip`, decide al abrir si el menú va debajo o arriba, y lo corre si tocaría un borde.
- **La barra** (R6–R8): `VehicleActions` arma el DOM en el orden en que se ve, con `useMediaQuery(DESKTOP_QUERY)`, así el foco sigue la vista (aclaración del 2026-12-12). En el celular, `WIDE_SCREEN_QUERY` elige los textos cortos, con el nombre completo para el lector. La disposición es CSS: una grilla `1fr auto` para la fila 1 y un flex que pasa a dos renglones si los dos botones no entran.
- **Botón "Más acciones"** (R5): propio, como el de la cuenta, con `Ellipsis`, el nombre "Más acciones para AB 123 CD" y el globo "Más acciones". Conserva el fondo gris claro mientras el menú está abierto.
- **Pantalla** (R9–R11):
  - `VehiclePage` usa `VehicleActions` y saca el pie con "Corregir patente" y "Eliminar vehículo";
  - `MileageCard` queda sin botón;
  - la ventana "Corregir patente" y la confirmación devuelven el foco a "Más acciones".
- **Lo que viene de 009** (R14): el resto de T046–T116 se hace sobre v10 ([quickstart.md](./quickstart.md#verificaciones-que-vienen-de-009)).

## Technical Context

**Language/Version**: sin cambios. Client: TypeScript 5.9 y React 19 sobre Node.js 22. Server: TypeScript 5.9 strict con ESM sobre Node.js 24, sin cambios en v10.

**Primary Dependencies**: sin dependencias nuevas. Client: `react`, `react-dom`, `react-router`, `pdf-lib`, `@pdf-lib/fontkit` y `lucide-react` 1.85, de la que se usan dos íconos más que ya trae, `Gauge` y `Ellipsis`. Server: sin cambios.

**Storage**: sin cambios. PostgreSQL 18 queda como en v9 ([data-model.md](./data-model.md#datos-guardados)).

**Testing**:

- **Client**: Jest + Testing Library + jest-axe, con `setMediaQuery` para los anchos y `renderAppStrict` para montar la app en una dirección. Los nuevos son de `placeMenu`, `Menu`, `VehicleMenu` y `VehicleActions`. Cambian los de `VehiclePage`, `MileageCard`, `EditPlatePage`, `MyVehiclesPage`, `Action`, `texts` y `GuanteraRouter`, que suma un helper para abrir el menú y la prueba de CL4. `AccountMenu.test.tsx` no cambia y tiene que seguir pasando ([research R13](./research.md#r13-pruebas)).
- **Server**: sin cambios; sus tests corren igual en CI.
- **Cobertura**: 70 % o más en los dos paquetes.
- **Disposición**: Chrome de escritorio con `<iframe>` del mismo origen a 320, 390, 768, 1.024 y 1.280 px, con la letra normal y al 200 % ([005]).
- **Manual**: [quickstart.md](./quickstart.md), V1–V8 y las verificaciones que vienen de 009.

**Target Platform**: sin cambios. Los navegadores de los últimos 2 años de v1, en celular y computadora, y Linux con Docker Compose en los servidores del dueño.

**Project Type**: aplicación web con una SPA (client) y una API REST JSON (server) en el mismo origen.

**Performance Goals** (SC-006):

- El menú se abre al instante, con la transición de RN11 de v4, de 200 ms o menos, sin pedidos a la cuenta.
- La pantalla del vehículo no cambia sus tiempos (RN8 de v5): v10 no suma pedidos ni consultas.
- Las acciones tardan lo mismo que en v9, porque llaman a lo mismo.

**Constraints**:

- Cada acción hace lo mismo que en v9, con las mismas direcciones, historial y avisos (FR-005, R2). Elegir una opción no consulta la cuenta (aclaración del 2026-12-12).
- El orden del DOM de la barra es el que se ve, en cada ancho, sin `tabindex` positivo ni `order` (aclaración del 2026-12-12, R6).
- Textos exactos de la spec, en español de Argentina.
- WCAG 2.2 AA, 320 px y letra al 200 % (FR-008). Cada nombre accesible contiene el texto que se ve (WCAG 2.5.3).
- Solo colores de RN1 de v4 y medidas en `rem`, sin valores sueltos en los `.css` ([004], [008]). Los íconos, con `Icon` ([007]).
- Sin comentarios ni secretos (CLAUDE.md).

**Scale/Scope**:

- **Client**:
  - **Nuevos**: `components/Menu/`, `components/VehicleMenu/` y `components/VehicleActions/` (cada uno con `.tsx` y `.css`), `hooks/useMenuButton.tsx` y `helpers/placeMenu.ts`.
  - **Cambian**:
    - pantallas y componentes: `VehiclePage` (`.tsx` y `.css`), `MileageCard` (`.tsx`), `AccountMenu` (`.tsx` y `.css`) y `EditPlatePage` (`EDIT_PLATE_OPENERS`);
    - hooks: `useAccountMenu`, sobre `useMenuButton`;
    - además: `texts.ts` (cinco textos), `vars.ts` (`DESKTOP_QUERY`, `MENU_VIEWPORT_MARGIN_REM`), `global.css` (`--menu-*`) y `types/` (`props.ts`, `hooks.ts` y `app.ts`).
  - **Tests**:
    - nuevos: `placeMenu`, `Menu`, `VehicleMenu` y `VehicleActions`;
    - cambian: `VehiclePage`, `MileageCard`, `EditPlatePage`, `MyVehiclesPage`, `Action`, `texts` y `GuanteraRouter`. `Icon.test.tsx` usa "Corregir patente" como texto de ejemplo y no cambia.
- **Server**: nada.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio (constitución 2.0.1) | Cómo lo cumple el plan | Antes de Phase 0 | Después de Phase 1 |
| --- | --- | --- | --- |
| **1. Lo más simple que cumpla la spec** | Sin dependencias, datos ni cambios en el server. La lógica del menú se extrae, no se copia (R1), y el aspecto también (R4). Elegir una opción usa la secuencia que ya usa "Cerrar sesión" (R2). La posición es un helper como el del globo (R3). La barra elige orden y textos con `useMediaQuery`, como el paginador (R6, R7), y su disposición es CSS sin anchos fijos (R8). Lo que no es lo más corto sale de la spec: dos órdenes del DOM según el ancho, por la aclaración del orden del foco (R6), y el cálculo de arriba o abajo, por RN3 y CL1 (R3) | ✅ | ✅ |
| **2. Español de Argentina** | Los cinco textos nuevos, tal cual de la spec, en `texts.ts`, con voseo ([contracts/ui.md](./contracts/ui.md#textos)). Sin direcciones nuevas | ✅ | ✅ |
| **3. Cero alcance fantasma** | Solo lo de la spec y sus aclaraciones. Lo que el plan decide por su cuenta es técnico y sale de requisitos que sí están: el hook y el componente compartidos, por "funciona igual" y "el mismo aspecto" de RN3 (R1, R4); el margen de 16 px, por RN3 de v6 (R3); y los textos completos en `visually-hidden`, por RN2 (R7). No suma una barra fija, un botón flotante, acciones nuevas, una dirección para el menú ni un menú que se abra arriba en el encabezado (Fuera de alcance) | ✅ | ✅ |
| **4. Verificable sin leer código** | [quickstart.md](./quickstart.md) relaciona cada CA, CL y SC con una comprobación en la app (V1–V8), con DevTools para medir distancias y anchos, el modo de dispositivo y la letra al 200 %, "Offline" y "Slow 4G", dos dispositivos, el teclado, el lector de pantalla, el verificador de contraste y el alto contraste. Ningún criterio necesita leer código | ✅ | ✅ |
| **5. Respeto por los datos del usuario** | No pide, guarda ni muestra ningún dato nuevo. La patente en el nombre de "Más acciones" ya está en la pantalla, y solo la ve el dueño | ✅ | ✅ |

**Convenciones de CLAUDE.md**:

- Se mantienen las capas: `pages/` orquesta (`VehiclePage`), `components/` presenta (`VehicleActions`, `VehicleMenu`, `Menu`, `MileageCard`), `hooks/` (`useMenuButton`) y `helpers/` reglas puras (`placeMenu`).
- Se mantienen también:
  - un `.tsx` + `.css` por componente en su carpeta PascalCase;
  - los tipos solo en `src/types/`, y `constants/` solo con datos;
  - los botones con `Action`, y los íconos con `Icon` y `lucide-react` ([004], [007]);
  - las ventanas como rutas hijas dentro de `Window`, con `goBack` y el `search` heredado ([004], [005]);
  - las confirmaciones y los menús con un paso en el historial (`useConfirmHistory`) ([004], [006]);
  - `useMediaQuery` con las consultas de `vars.ts` ([007]);
  - las variables por uso en `global.css` y las medidas en `rem` ([004], [008]);
  - los tests espejo en `__tests__/`, sin comentarios y sin secretos.
- La línea [007] de "solo los seis botones de RN3" pasa a siete, y la de [006] que dice "con la lógica en `useAccountMenu`" pasa a nombrar `useMenuButton` (ver Fases, paso de mantenimiento).
- "Cada bug lleva un test que falla antes de la corrección", como siempre.

**Resultado**: pasa en los dos momentos. No hay violaciones que justificar.

## Project Structure

### Documentation (this feature)

```text
specs/010-acciones-vehiculo/
├── spec.md              # Spec (con las aclaraciones del 2026-12-12, antes de redactar y de clarify)
├── plan.md              # Este archivo
├── research.md          # Phase 0: decisiones R1–R14
├── data-model.md        # Phase 1: sin datos guardados nuevos; estado del client
├── quickstart.md        # Phase 1: controles, datos de prueba, escenarios V1–V8 y verificaciones que vienen de 009
├── contracts/
│   └── ui.md            # VehicleActions, VehicleMenu, Menu, AccountMenu, MileageCard, foco, textos y accesibilidad
├── checklists/
│   └── requirements.md  # Checklist de la spec
└── tasks.md             # Phase 2 (/speckit-tasks; no lo crea /speckit-plan)
```

No hay `contracts/api.md`, porque la API no cambia. Siguen vigentes [contracts/api.md de 009](../009-kilometraje-actual/contracts/api.md), [contracts/addresses.md de 008](../008-mantenimiento-tecnico/contracts/addresses.md) y el [contrato de la libreta](../001-libreta-services/contracts/libreta-pdf.md). Este plan también actualizó la fila de 010 de [specs/README.md](../README.md).

### Source Code (repository root)

Solo lo que cambia. El resto queda como en el [plan de v9](../009-kilometraje-actual/plan.md#source-code-repository-root).

```text
.
├── CLAUDE.md                                   # Paso de mantenimiento al final (ver Fases)
├── specs/README.md                             # Mapa de specs (al planificar y otra vez al cerrar)
└── client/
    ├── src/
    │   ├── components/
    │   │   ├── Menu/                           # Nuevo: el panel y las opciones de los dos menús
    │   │   ├── VehicleMenu/                    # Nuevo: "Más acciones" y su menú
    │   │   ├── VehicleActions/                 # Nuevo: la barra, su orden y sus textos por ancho
    │   │   ├── AccountMenu/                    # Usa Menu; su CSS se queda con el botón y el email
    │   │   └── MileageCard/                    # Sin botón
    │   ├── hooks/
    │   │   ├── useMenuButton.tsx               # Nuevo: la lógica que hoy está en useAccountMenu
    │   │   └── useAccountMenu.tsx              # Sobre useMenuButton, con la misma API
    │   ├── helpers/placeMenu.ts                # Nuevo: abajo o arriba, y el corrimiento
    │   ├── pages/
    │   │   ├── VehiclePage/                    # Usa VehicleActions; sin el pie; el opener de la confirmación
    │   │   └── EditPlatePage/EditPlatePage.tsx # EDIT_PLATE_OPENERS = ["vehicle-menu-button"]
    │   ├── constants/texts.ts  vars.ts         # Cinco textos; DESKTOP_QUERY y MENU_VIEWPORT_MARGIN_REM
    │   ├── styles/global.css                   # --account-menu-* pasan a --menu-*
    │   └── types/                              # props.ts, hooks.ts y app.ts
    └── __tests__/                              # Espejo: los nuevos, y VehiclePage, MileageCard, EditPlatePage, MyVehiclesPage, Action, texts y GuanteraRouter
```

**Structure Decision**: el paquete `client/` con sus capas, sin carpetas de primer nivel nuevas, y `server/` sin cambios. La barra y el menú del vehículo son componentes de `components/`, que presentan, y `VehiclePage` sigue orquestando. La lógica compartida de los menús va en `hooks/`, la regla de posición en `helpers/` y su aspecto compartido en un componente.

## Fases de implementación

El detalle va en `tasks.md` (`/speckit-tasks`). Cada fase termina con los tests del client en verde, y la app se puede usar en el navegador al final de cada una.

1. **Base** (sin cambios visibles):
   - `texts.ts` con los cinco textos, `vars.ts` con `DESKTOP_QUERY` y `MENU_VIEWPORT_MARGIN_REM`, los tipos nuevos, y `pendingLabel` como `React.ReactNode`, con su test en `Action`;
   - `placeMenu` con sus tests (R3);
   - `useMenuButton` extraído de `useAccountMenu`, y `Menu` con las variables `--menu-*`. `AccountMenu` pasa a usarlos, y `AccountMenu.test.tsx` tiene que pasar sin cambios (R1, R4).
2. **User Story 1 (P1)**: `VehicleActions` con "Agregar service", "Actualizar kilometraje" (`Gauge`) y "Descargar libreta":
   - el orden y la disposición por ancho, y los textos cortos con sus nombres;
   - "Preparando…" en el celular;
   - `MileageCard` sin botón;
   - `VehiclePage` con la barra.

   Tests de CA1, CA3–CA5, CA11 y CL12. "Corregir patente" y "Eliminar vehículo" siguen al final hasta la fase 3, así la app se puede usar entera.
3. **User Story 2 (P1)**: `VehicleMenu` en la barra, con `Menu`, `useMenuButton` y `placeMenu`:
   - las dos opciones, con R2;
   - el botón abierto con fondo gris claro, y "Eliminar vehículo" en rojo oscuro al pasar el mouse;
   - `EDIT_PLATE_OPENERS` y el opener de la confirmación;
   - sin `.vehicle-page__footer` (FR-002).

   Tests de CA2, CA6–CA9, CA13, CA14, CL1, CL5, CL6, CL8–CL10. `GuanteraRouter.test.tsx` pasa a abrir el menú con un helper, y sus pruebas de historial siguen pasando.
4. **User Story 3 (P2)**: la barra sin services en los tres anchos (CA12, CL13, RN5), y el paso a los cuatro botones con el primer service.
5. **User Story 4 (P3)**:
   - el orden de Tab y del lector en cada ancho (CA10, CL7);
   - los nombres con TalkBack y VoiceOver simulados con jest-axe y los roles;
   - CL4 con los dos menús en `GuanteraRouter`;
   - CL2 con el vehículo eliminado en el mock;
   - la disposición en Chrome a 320 px con la letra al 200 % (CL3, CL11, CA14).
6. **Polish y cierre**:
   1. Lint, type-check, cobertura de 70 % o más y build en el client, y la imagen de producción. Los controles de [quickstart.md](./quickstart.md#controles-automáticos), con `sh .husky/pre-commit`. `nplus1 scan` otra vez (T069 de 003).
   2. Un recorrido de un agente en Chrome de escritorio con lo que se pueda probar ahí: V1, V3–V5 y V7 con dos sesiones y "Offline", V2 y V6 en marcos de 320, 390, 768, 1.024 y 1.280 px con la letra normal y al 200 %, y el menú cerca del borde de abajo.
   3. Verificaciones manuales de [quickstart.md](./quickstart.md): V1–V8 en el celular y en la computadora, y las que vienen de 009. Las hace el dueño.
   4. **Mantenimiento**: Actualizar CLAUDE.md con las decisiones de diseño y convenciones nuevas de esta feature, una línea por decisión, con referencia a la spec (p. ej. '[003] …'). No agregar entradas por agregar: solo información transversal y relevante para futuras features. Candidatas:
      - `[010]` Los menús (`AccountMenu` y `VehicleMenu`) comparten la lógica de `useMenuButton` (historial, toque afuera, teclado y foco) y el aspecto de `Menu` (`--menu-*`). Una opción se elige con `chooseItem`: foco en el botón, `closeAndRelease()` y después la acción. `placeMenu` abre el menú arriba si no entra debajo.
      - `[010]` Una barra cuyo orden cambia con el ancho arma el DOM en el orden en que se ve (`useMediaQuery` con `DESKTOP_QUERY`), sin `order` de CSS ni `tabindex`. Lo que tiene estado, como un menú, queda en el mismo padre con la misma `key` en todos los anchos, así React no lo crea otra vez. Un texto corto del celular va en un `span` con `aria-hidden` y el completo en `visually-hidden`, también en `pendingLabel`.
      - La línea `[006]` del menú de la cuenta pasa a nombrar `useMenuButton`, y la `[007]` de los botones con solo un ícono pasa a siete, con "Más acciones", cuyo globo dice menos que su nombre.
      - La línea `[007]` de `useMediaQuery`, si conviene sumar `DESKTOP_QUERY`.
      - La línea `[002]` de N+1: el resultado de `nplus1 scan` del paso 6.1.

      En ese mismo paso, actualizar `specs/README.md`:
      - la fila de 010 (número, nombre, qué aporta, estado y rama);
      - las filas de 004, 006, 007 y 009 si cambia su estado;
      - las notas `004 -> 010`, `006 -> 010`, `007 -> 010` y `009 -> 010`, con lo que haya cambiado al implementar;
      - el fuera de alcance acumulado.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Siguen vigentes las justificaciones de v1 a v9 (ver el [plan de v4](../004-diseno-busqueda/plan.md#complexity-tracking)). v10 no agrega violaciones: no suma dependencias, capas ni paquetes. Las dos decisiones que no son las más cortas salen de la spec y están en research:

- el DOM de la barra en dos órdenes según el ancho, para que el foco siga lo que se ve (aclaración del 2026-12-12, R6);
- el cálculo de abajo o arriba al abrir el menú (RN3 y CL1, R3).
