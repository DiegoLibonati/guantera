# Contrato: medidas en rem (iteración 1)

**Spec**: [spec.md](../spec.md) · **Plan**: [plan.md](../plan.md) · **Research**: [R1–R5, R12 y R13](../research.md#r1-qué-medidas-no-están-en-rem-fr-001-rn1)

## La regla

Toda medida de los estilos de Guantera está en `rem`, con 1 rem = 16 px con la letra normal del navegador (RN1). La raíz sigue con `font-size: 100%` ([004]).

| Se puede | No se puede |
| --- | --- |
| `rem` | `px` y las otras unidades absolutas (`pt`, `pc`, `cm`, `mm`, `in`) |
| Valores sin unidad: alto de renglón, `flex`, `z-index`, `font-weight`, opacidad | `em`, `ex`, `ch`, `lh`, `cap`, `ic`: dependen de la letra o del renglón del propio elemento |
| `%` y las unidades de la ventana (`vw`, `vh`, `dvh`): son proporciones, no medidas fijas | |
| `ms`, `deg`, `fr` | |

Vale también para los cortes de pantalla (`@media`), los de los contenedores (`@container`), los bordes, el anillo de foco y las sombras. Las variables por uso de `global.css` siguen como en [004]: ningún `.css` escribe un valor suelto que no sea de los que ya escribía.

## Qué cambia

Inventario de [R1](../research.md#r1-qué-medidas-no-están-en-rem-fr-001-rn1). Ningún número cambia: solo la unidad, o la forma de escribir el mismo valor.

| Dónde | v7 | v8 | Por qué da lo mismo |
| --- | --- | --- | --- |
| 22 `@media` (16 `.css` y `global.css`) | `(min-width: 40em)`, `(min-width: 64em)` | `(min-width: 40rem)`, `(min-width: 64rem)` | En `@media`, `em` y `rem` usan la letra que eligió el dueño en el navegador (R2) |
| `TextField`, `PasswordField`, `WorkDoneField`, `DateField`, `ServiceRecordFilters`, `StateCard` | `@container (max-width: 10em)` | `@container (max-width: 10rem)` | Los contenedores tienen la letra de 1 rem (R2) |
| `Paginator` | `@container (max-width: 12.75em)` | `@container (max-width: 12.75rem)` | Ídem |
| `global.css` | `--measure: 32em` | `--measure: 32rem` | `.service-record-item__work-done` tiene la letra de 1 rem (R3) |
| `AlertMessage.css` | `calc((1lh - var(--icon-size-control)) / 2)` | `calc((1.5 * var(--font-size-sm) - var(--icon-size-control)) / 2)` | Renglón de 1,5 y letra chica (R3) |
| `Toast.css` | `calc((1lh - var(--icon-size-control)) / 2)` | `calc((1.5 * var(--font-size-md) - var(--icon-size-control)) / 2)` | Renglón de 1,5 y letra de 1 rem (R3) |
| `FieldHint.css` | `calc((1lh - var(--icon-size-error)) / 2)` | `calc((1.25rem - var(--icon-size-error)) / 2)` | Su renglón está fijo en `1.25rem` (R3) |
| `global.css`, `.visually-hidden` | `width: 1px; height: 1px; margin: -1px` | `0.0625rem` y `-0.0625rem` | No se pinta (R3) |
| `vars.ts`, `WIDE_SCREEN_QUERY` | `(min-width: 40em)` | `(min-width: 40rem)` | Igual que en `@media` (R2) |
| `vars.ts` y `Tooltip.tsx` | `TOOLTIP_VIEWPORT_MARGIN_PX = 8` | `TOOLTIP_VIEWPORT_MARGIN_REM = 0.5`, por la letra de la raíz | La única diferencia permitida (FR-003, R4) |

## Lo que sigue igual

- **Lo que mide el navegador mientras se usa**: `top` y `left` del globo y el alto de "Qué se hizo", que se escriben en px desde JS (Assumptions, R5).
- **`ICON_SIZES`**: números del SVG para la proporción del trazo; el tamaño en pantalla sale de `--icon-size-*`, en rem (R5).
- **La libreta**: puntos de PDF.
- **Los emails**: texto plano, sin estilos.

## Con otros tamaños de letra

| Letra del navegador | 1 rem | Cortes de pantalla | Globo al borde de la ventana |
| --- | --- | --- | --- |
| Normal (16 px) | 16 px | 640 y 1.024 px | 8 px |
| "Grande" (20 px) | 20 px | 800 y 1.280 px | 10 px (en v7, 8) |
| "Muy pequeña" (9 px en Chrome) | 9 px | 360 y 576 px | 4,5 px (en v7, 8) |

Todo lo demás, bordes incluidos, mide lo mismo que en v7 con cada tamaño de letra (SC-001, SC-002, CL4). El zoom del navegador agranda o achica todo, como siempre (CL5).

## Control automático

Parte de FR-011 ([R12](../research.md#r12-controles-automáticos-fr-011)). Corre en `.husky/pre-commit` y en el trabajo "Convenciones" de CI, y falla si encuentra algo:

```sh
grep -rnE --include='*.css' '[0-9.](px|pt|pc|cm|mm|in|em|ex|ch|lh|cap|ic)\b' client/src
```

Probado el 2026-12-07 sobre v7: encuentra los 36 renglones del inventario (22 `@media`, 7 `@container`, `--measure`, tres `1lh` y tres `1px`) y nada más. `rem` no coincide, porque antes de `em` hay una `r` y no un número.

La convención la cuida este control. Que se vea igual se comprueba en Chrome ([R13](../research.md#r13-se-ve-igual-al-píxel-fr-003-sc-001-sc-002-sc-003-cl4-cl5)), porque jsdom no calcula la disposición.
