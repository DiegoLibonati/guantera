# Quickstart: validar Guantera v7

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Contrato**: [ui](./contracts/ui.md) · **Base**: quickstart de [v6](../006-mi-perfil/quickstart.md), [v5](../005-listas-paginadas/quickstart.md), [v4](../004-diseno-busqueda/quickstart.md), [v3](../003-varios-vehiculos/quickstart.md) y [v2](../002-cuentas-sincronizacion/quickstart.md)

Esta guía comprueba que la feature funciona usando la app, como lo haría el dueño (principio 4). No repite los escenarios de la spec: los nombra por su código (CA, CL, SC, RN). También dice cómo hacer, sobre v7, las verificaciones que quedaron pendientes de 006.

## Requisitos y puesta en marcha

Los de [v6](../006-mi-perfil/quickstart.md#requisitos-y-puesta-en-marcha), más:

- una computadora con Windows, para el modo de alto contraste real (CA23);
- una tablet o un celular con un mouse Bluetooth, para CL3;
- la opción de reducir el movimiento del sistema (CL4).

```bash
cp .env.example .env
docker compose -f dev.docker-compose.yml up --build
```

Guantera queda en `http://localhost:3000` y los emails en `http://localhost:8025` (Mailpit). v7 no tiene migración: la base sigue como en v6.

## Controles automáticos

Los de [v6](../006-mi-perfil/quickstart.md#controles-automáticos), con estos cambios:

| Comando o búsqueda                                              | Resultado esperado                                                                                                                                                                                                       |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run test:coverage` en `client/`                            | Todo pasa con 70 % o más, con `Icon`, `IconButton`, el globo (temporizadores, mouse, toque, teclado, Escape, `pointerdown`), `placeTooltip`, `AlertMessage`, `FieldHint`, `useMediaQuery`, las siete ventanas mientras guardan y los textos sin emojis, con jest-axe sin excepciones ([research R18](./research.md#r18-pruebas-fr-009-sc-001sc-010)) |
| `npm run build` en `client/`                                    | Anotar el peso con gzip del chunk inicial y compararlo con el de v6 (108,96 kB, T062 de 006). La libreta sigue en su propio chunk                                                                                         |
| `grep -rn "strokeWidth\|absoluteStrokeWidth" client/src`        | Solo en `client/src/components/Icon/Icon.tsx` (research R2)                                                                                                                                                             |
| `grep -rn "←\|›\|▾" client/src`                                 | Nada                                                                                                                                                                                                                     |
| `grep -rnE "#[0-9a-fA-F]{3,8}\b\|rgb\(" client/src --include=*.css` | Solo `client/src/styles/global.css` ([004])                                                                                                                                                                         |
| `server/`                                                       | No cambia. Sus controles se corren igual, porque lo pide CI                                                                                                                                                              |
| `nplus1 scan`                                                   | Se corre otra vez (T069 de 003). v7 no toca el server; si sigue sin ver las rutas de `/api`, se anota como en 006                                                                                                        |

## Datos de prueba

- **Cuentas y vehículos**: los de [v5](../005-listas-paginadas/quickstart.md#datos-de-prueba) y [v6](../006-mi-perfil/quickstart.md#datos-de-prueba). Ana tiene AB 123 CD con 37 services (4 páginas), AC 456 EF y A 123 BCD. Beto y Carla sirven para "No se pudo cambiar el email".
- **Dos services del mismo día** (escenario 5 de la User Story 1, CL1): en AC 456 EF, cargá desde Guantera dos services del 15/03/2026, uno a 45.000 km y otro a 46.200 km.
- **Un vehículo sin services**: agregá AD 200 BB a Ana desde Guantera.
- **Una cuenta sin vehículos**: creá `sinvehiculos@mail.com` y confirmala con Mailpit.
- **Enlaces que ya no sirven**: abrí dos veces el de recuperación, el de confirmación y el de cambio de email, como en V4 de v6.

## Escenarios de validación

Cada escenario se hace en el celular y en la computadora, salvo que diga otra cosa. "Con mouse" es la computadora o la tablet con mouse.

| #   | Qué se comprueba | Cómo | Resultado esperado |
| --- | ---------------- | ---- | ------------------ |
| V1  | User Story 1: la tarjeta de service (CA6–CA9, CA13, CL1, CL10) | En AB 123 CD y en AC 456 EF, hacé los escenarios 1 a 7. Para el 2, dejá el mouse sobre el lápiz y contá medio segundo; después llegá con Tab. Para el 5, recorré con TalkBack y con VoiceOver los dos services del 15/03/2026. Para el 6, achicá la ventana del navegador hasta que el último service quede pegado al borde de abajo. Para CL10, abrí "Editar service" con el teclado y cerrala con Escape, y después con el mouse y "Cancelar" | Lápiz azul y tacho rojo abajo a la derecha, a 8 px, sin "Editar" ni "Eliminar". Con mouse, fondo #EDEEF1 y el color fuerte; el globo aparece a los 0,5 s, debajo y entero, o arriba si no entra; con Tab, enseguida. Los dos services del mismo día se anuncian distinto. En el celular, tocar no muestra ningún globo. Al cerrar con Escape, el foco vuelve al lápiz con su anillo y su globo; con el mouse, sin globo |
| V2  | User Story 2: cada ícono en su lugar (CA2, CA3, CA14–CA22, CL9, CL14, CL16, RN2, SC-001) | Recorré "Mis vehículos", AB 123 CD, AD 200 BB, "Mi perfil", el menú de la cuenta, las siete ventanas, las dos confirmaciones, las pantallas sin sesión y las de los enlaces, y "No encontramos lo que buscás.". Provocá los escenarios 1 a 13: "Kilometraje" vacío, "Service guardado.", "Offline" al guardar, AB 123 CD eliminado desde otro dispositivo, "Tu sesión se cerró…", una búsqueda sin resultados, los tres enlaces usados y "No se pudo cambiar el email". Para CL9, tocá cada ícono dentro de un campo. Para CL16, eliminá una cuenta y equivocá la contraseña en "Iniciá sesión". Compará cada ícono con la tabla de [contracts/ui.md](./contracts/ui.md#íconos-por-lugar) | Cada ícono es el de RN3, RN4 o RN5, de línea y del mismo grosor, en el color de su texto. Ninguno junto a datos, en títulos, en los botones de RN2, en la pista, en los avisos de límite ni en los mensajes que no son rojos. Las confirmaciones y las pantallas de los enlaces, con el ícono, el título y el texto centrados. El calendario del campo "Fecha" abre el calendario en el celular y pone el cursor en la computadora; la lupa pone el cursor; el calendario y la flecha del filtro abren la lista. Con el menú de la cuenta abierto, y con la lista del año abierta en los navegadores que lo permiten, la flecha apunta hacia arriba. "Limpiar filtros", con la X en los dos lugares |
| V3  | User Story 3: el ojo, la X, el paginador y el botón de la cuenta (CA10–CA13, CL2, CL3, CL6, CL7, CL11–CL13, CL15, SC-003, SC-004, SC-008) | Hacé los escenarios 1 a 10. Para el 1, en cada campo de contraseña. Para el 2, cerrá cada una de las siete ventanas con la X. Para el 3 y CL2, con "Slow 4G", tocá "Guardar" y enseguida la X, "Cancelar" y Escape en cada ventana. Para el 5 a 7, AB 123 CD en un celular de 320 px y en la computadora. Para CL12, achicá la ventana de la computadora a menos de 640 px. Para CL3, la tablet con mouse: pasá el mouse y después tocá la pantalla. Para CL7, Escape con el globo de la X a la vista. Para CL11, la ventana "Corregir patente" con la letra al 200 % | El ojo cambia a ojo tachado y lo escrito sigue. Las siete ventanas tienen la X arriba a la derecha, a la altura del título; las confirmaciones, no. Mientras guarda, la X, "Cancelar" y Escape no hacen nada, y "Cancelar" está deshabilitado. En el celular, el paginador en una fila: flecha, "Página 2 de 4" y flecha, blancas con borde gris; en la página 1, "Página 1 de 4" en el mismo lugar. En la computadora, "Anterior" y "Siguiente" con sus flechas. Debajo de 640 px con mouse, globos "Página anterior" y "Página siguiente". El globo del botón de la cuenta, corrido a la izquierda y entero; con el menú abierto, ninguno. Escape cierra el globo y la ventana. El título pasa de renglón antes de la X |
| V4  | Teclado y lector de pantalla (FR-004, FR-007, SC-002, escenario 1 de la User Story 4, aclaración de la X) | Solo con el teclado en la computadora: recorré una pantalla de vehículo, abrí "Agregar service", Shift+Tab desde "Fecha" hasta la X, Enter, y repetí en las otras ventanas. Después, solo con TalkBack y con VoiceOver: llegá a cada botón de RN3 y a "Agregar service" | La X está antes de los campos y Enter cierra como "Cancelar", con el foco en el botón que abrió la ventana. Cada botón de RN3 se anuncia con su nombre de RN3, una sola vez. "Agregar service" se anuncia solo "Agregar service": ningún ícono se lee |
| V5  | Alto contraste y contraste (CA23, CL17, SC-005) | En Windows, con el modo de alto contraste, recorré lo mismo que en V2. Medí con el verificador de contraste cada ícono contra su fondo | Todos los íconos se ven, en el color del texto del sistema. El globo se distingue del fondo. La foto puede quedar sin círculo, pero la silueta se ve. Solo colores de RN1 de v4; cada ícono, 3 a 1 o más |
| V6  | Letra grande y 320 px (CA4, CL5, CL11, CL15, SC-006, escenarios 3 y 4 de la User Story 4) | Con la letra del navegador en "Grande" y al 200 % en el celular de 320 px, y en Chrome de escritorio a 320, 375, 800 y 1.280 px, recorré lo mismo que en V2 | Los íconos crecen con el texto y siguen centrados con él. Nada se desplaza de costado. Con la letra "Grande", el paginador sigue en una fila, con "Página X de Y" en dos renglones si hace falta. Al 200 % en el celular de 320 px, "Página X de Y" va arriba de las flechas, en un renglón. El ojo pasa debajo del campo angosto, a la derecha. El lápiz y el tacho siguen centrados en sus botones |
| V7  | Conexión lenta y movimiento reducido (CA24, CL4, SC-007, escenarios 5 y 6 de la User Story 4) | Con "Slow 4G" real, abrí cada pantalla después de actualizar. Con la opción de reducir el movimiento del sistema, hacé aparecer un globo. En el celular de referencia, medí los tiempos de v2 a v6 | Los íconos aparecen junto con el texto, sin cuadros vacíos ni parpadeo. El globo aparece sin transición. Los tiempos de v2 a v6 se siguen cumpliendo |
| V8  | La libreta (CA5, FR-006, SC-009, escenario 7 de la User Story 4) | Descargá la libreta de AB 123 CD | Igual que en v6: sin íconos ni emojis |

SC-010 se cumple con V1–V8 y con las verificaciones de abajo.

## Verificaciones que vienen de 006

T069–T077 y T079–T120 de [tasks.md de v6](../006-mi-perfil/tasks.md) se hacen sobre v7 con la [guía de v6](../006-mi-perfil/quickstart.md), que incluye las de 005, 004, 003 y 002, con lo que les falta según "Pasa a la próxima spec":

- el celular real (Android e iPhone), con Atrás y el gesto de Atrás;
- TalkBack y VoiceOver;
- el throttling real y la opción de reducir el movimiento del sistema;
- dos dispositivos reales;
- los tiempos en el celular de referencia;
- el email en Gmail y en Outlook, en producción;
- la prueba de 1.000 dueños;
- los gestores de contraseñas y el teclado del celular;
- Lighthouse y el modo oscuro del dispositivo;
- Firefox y Safari;
- las libretas, con Acrobat Reader o `pdffonts`;
- producción: los encabezados, el proxy, las copias, el monitoreo y el SMTP real;
- la revisión de FR-011 de v2;
- la revisión antes de cada commit;
- los 48 px con pantalla táctil y la letra grande en el celular real: suman el lápiz, el tacho, el ojo, la X y las flechas del paginador;
- T069 de v3: el resultado de `nplus1 scan` de los controles automáticos.

T121 de v6 (el subrayado de "Editar" al cerrar su ventana en el celular) no pasa, porque "Editar" deja de existir.

### Cómo leer los escenarios de v6 a v2 en v7

| En v6 a v2                                                     | En v7                                                                                                   |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| "Editar" y "Eliminar" de la tarjeta de service                 | El lápiz y el tacho. Se anuncian "Editar service del…" y "Eliminar service del…"                        |
| "Mostrar" y "Ocultar" en los campos de contraseña              | El ojo: "Mostrar contraseña" y "Ocultar contraseña"                                                     |
| "Anterior" y "Siguiente" en el celular, en dos filas           | Las flechas, en una fila con "Página X de Y": "Página anterior" y "Página siguiente"                     |
| "← Mis vehículos"                                              | "Mis vehículos" con la flecha de Lucide; se anuncia igual                                               |
| Cerrar una ventana con "Cancelar", Escape o Atrás              | También con la X. Mientras se guarda, ni la X, ni "Cancelar", ni Escape la cierran, tampoco en las de v4 |
| "Descargar libreta" con una flecha hacia abajo                 | Con un documento con una flecha                                                                         |
| Los mensajes en rojo, solo texto                               | Con el círculo con el signo de exclamación a la izquierda                                               |
