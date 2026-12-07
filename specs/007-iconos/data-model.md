# Data Model: Guantera v7 — Íconos

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Research**: [research.md](./research.md)

v7 no pide ni guarda ningún dato nuevo (Assumptions, principio 5):

- **Base de datos**: sin migración. Las tablas, los `CHECK` y los índices de [006](../006-mi-perfil/data-model.md) siguen iguales.
- **API**: sin endpoints nuevos ni cambios en los que hay. Siguen vigentes [contracts/api.md de 006](../006-mi-perfil/contracts/api.md) y los anteriores.
- **Server**: no cambia.
- **Navegador**: nada nuevo en la dirección ni en el almacenamiento.

Lo que sigue es el vocabulario y el estado del client que agrega v7.

## Glosario: spec → código

| Spec                                    | Código                                                                                                |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Ícono (RN1)                             | `Icon` (`components/Icon/`), con un componente de `lucide-react` y un tamaño de `IconSize`              |
| Botón con solo un ícono (RN3)           | `IconButton` (`components/IconButton/`), salvo el botón de la cuenta, que sigue en `AccountMenu`     |
| Globo (RN3)                             | `Tooltip` (`components/Tooltip/`) con la lógica en `useTooltip` y la ubicación en `placeTooltip`     |
| Nombre que se anuncia (RN3)             | `aria-label` del botón; el globo muestra el mismo texto                                              |
| Mensaje en rojo (RN4)                   | `AlertMessage` (`components/AlertMessage/`)                                                          |
| Línea de error de un campo (RN4)        | `FieldHint` (`components/FieldHint/`) con `error`                                                    |
| La X de las ventanas (FR-005)           | El `IconButton` `window-close` de `Window`                                                           |
| "Mientras se guarda" (CL2)              | La prop `pending` de `Window`, que cada ventana toma de su estado `pending`                          |
| Celular / desde 640 px (RN6)            | `useMediaQuery(WIDE_SCREEN_QUERY)` en el paginador; los cortes `40em` del CSS                         |
| Dispositivo con mouse (RN3, RN6)        | `matchMedia(HOVER_QUERY)` (`(any-hover: hover)`) y `pointerType === "mouse"`                          |
| Llegar con el teclado (RN3)             | El evento `focus` con el botón en `:focus-visible`                                                  |
| Foto genérica (RN5)                     | `Avatar`, un círculo con `UserRound` adentro                                                         |
| Pantalla de un enlace con ícono (RN4)   | `AuthCard` con las props `icon` y `text`                                                             |

## Constantes

**`client/src/constants/vars.ts`** (se agregan):

| Constante                    | Valor                                                | Uso                                                                      |
| ---------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------ |
| `ICON_STROKE_WIDTH`          | `1.75`                                               | El trazo de todos los íconos, con `absoluteStrokeWidth` (RN1)            |
| `ICON_SIZES`                 | `{ error: 16, control: 20, state: 32, avatar: 56 }`  | El tamaño nominal de cada uso, en px con la letra de 16 px (RN1, RN5)    |
| `TOOLTIP_DELAY_MS`           | `500`                                                | La espera del globo con el mouse (RN3)                                   |
| `TOOLTIP_VIEWPORT_MARGIN_PX` | `8`                                                  | La distancia mínima del globo al borde de la pantalla (CL13)             |
| `COARSE_POINTER_QUERY`       | `"(pointer: coarse)"`                                | El campo "Fecha" (hoy está dentro de `useCoarsePointer`)                 |
| `WIDE_SCREEN_QUERY`          | `"(min-width: 40em)"`                                | El paginador (RN6)                                                       |
| `HOVER_QUERY`                | `"(any-hover: hover)"`                               | El globo (RN3)                                                           |

**`client/src/styles/global.css`** (se agregan, en `:root`; no cambian en los cortes):

| Variable              | Valor                  | Uso                                                           |
| --------------------- | ---------------------- | ------------------------------------------------------------- |
| `--icon-size-error`   | `1rem`                 | La línea de error de los campos                               |
| `--icon-size-control` | `1.25rem`              | Botones, menú, campos, avisos, mensajes, paginador y foto del encabezado |
| `--icon-size-state`   | `2rem`                 | Estados, pantallas de los enlaces y confirmaciones            |
| `--icon-size-avatar`  | `3.5rem`               | La foto de "Mi perfil"                                        |
| `--tooltip-offset`    | `var(--space-1)`       | El hueco entre el botón y la burbuja del globo                |
| `--tooltip-max-width` | `20rem`                | El ancho máximo del globo                                     |

Sale `--paginator-row-gap`, que solo usaba el paginador de dos filas.

**`client/src/constants/texts.ts`**: los textos de [contracts/ui.md](./contracts/ui.md#textos).

**`client/src/types/`** (CLAUDE.md: tipos exportados solo en `src/types/`):

| Archivo    | Tipos nuevos                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------- |
| `app.ts`   | `IconSize` (`keyof typeof ICON_SIZES`) y `TooltipPlacement` (`top`, `left` y `side: "below" \| "above"`)             |
| `props.ts` | `IconProps`, `IconButtonProps`, `TooltipProps`, `AlertMessageProps` y `FieldHintProps`; `ActionProps.iconPosition`, `TextFieldProps.icon`, `AuthCardProps.icon` y `text`, y `WindowProps.pending` |
| `hooks.ts` | `UseTooltip` y `UseMediaQuery` (`boolean`), que reemplaza a `UseCoarsePointer`                                       |

## Estado del client

Nada de esto se guarda: vive mientras el componente está montado.

### Globo (`useTooltip`)

| Estado      | Entra cuando                                                                                       | Sale a                                                                                     |
| ----------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Cerrado     | Al montarse, y desde cualquier estado según las otras filas                                        | Esperando, con el mouse; Abierto, con el foco del teclado                                  |
| Esperando   | `pointerenter` del mouse sobre el botón, con `any-hover: hover`, sin `disabled` y sin un `pointerdown` pendiente | Abierto a los 500 ms; Cerrado si el mouse sale antes, con `pointerdown` o con `disabled`   |
| Abierto     | Se cumplen los 500 ms, o llega el `focus` con `:focus-visible` y `any-hover: hover`                 | Cerrado: ver abajo                                                                         |

- **Se cierra** cuando no queda ni el mouse (sobre el botón o el globo) ni el foco del teclado, con Escape, con `pointerdown` sobre el botón o cuando `disabled` pasa a cierto.
- **Después de un `pointerdown`**, el mouse no lo vuelve a abrir hasta salir del botón y entrar otra vez. El foco del teclado sí.
- **La posición** (`TooltipPlacement`) se calcula al abrirse, al cambiar `label` y con `resize` o `scroll` mientras está abierto.

### Ventana (`Window`)

| `pending` | La X                                | Escape                           | "Cancelar" (cada página)          |
| --------- | ----------------------------------- | -------------------------------- | --------------------------------- |
| `false`   | Llama a `onClose`                   | Llama a `onClose`                | Llama a `close`                   |
| `true`    | `aria-disabled="true"`, no hace nada | `preventDefault()`, no hace nada | `aria-disabled="true"`, no hace nada |

Las siete ventanas pasan su `pending`: "Agregar vehículo", "Corregir patente", "Agregar service" y "Editar service" (las cuatro de v4, que hasta v6 cerraban mientras guardaban), y "Eliminar tu cuenta", "Cambiar email" y "Cambiar contraseña". En las cuatro de v4, `close` vuelve sin hacer nada con `pendingRef.current`, como ya hacen las de v6.

### Campo de contraseña (`PasswordField`)

El estado `visible` de hoy elige el ícono y el nombre: `false` → `Eye` y "Mostrar contraseña"; `true` → `EyeOff` y "Ocultar contraseña". Cambiarlo no toca `value`.

### Paginador (`Paginator`)

| `useMediaQuery(WIDE_SCREEN_QUERY)` | Flechas                                                                                   |
| ---------------------------------- | ----------------------------------------------------------------------------------------- |
| `false` (menos de 640 px)          | `IconButton` `secondary`: "Página anterior" y "Página siguiente", con globo si hay mouse  |
| `true` (desde 640 px)              | `Action` `secondary`: "Anterior" con la flecha a la izquierda y "Siguiente" con la flecha a la derecha |

`page`, `pageCount` y `busy` no cambian, y la página sigue en la dirección como en [005].
