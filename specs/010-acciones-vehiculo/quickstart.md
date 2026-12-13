# Quickstart: validar Guantera v10

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Contrato**: [ui](./contracts/ui.md) · **Base**: quickstart de [v9](../009-kilometraje-actual/quickstart.md), [v8](../008-mantenimiento-tecnico/quickstart.md), [v7](../007-iconos/quickstart.md), [v6](../006-mi-perfil/quickstart.md), [v5](../005-listas-paginadas/quickstart.md), [v4](../004-diseno-busqueda/quickstart.md), [v3](../003-varios-vehiculos/quickstart.md) y [v2](../002-cuentas-sincronizacion/quickstart.md)

Esta guía comprueba que la feature funciona usando la app, como lo haría el dueño (principio 4). No repite los escenarios de la spec: los nombra por su código (CA, CL, SC, RN). También dice cómo hacer, sobre v10, las verificaciones que quedaron pendientes de 009.

## Requisitos y puesta en marcha

Los de [v9](../009-kilometraje-actual/quickstart.md#requisitos-y-puesta-en-marcha): el celular de referencia, un iPhone, una computadora con Chrome y Safari, axe DevTools, un verificador de contraste, TalkBack y VoiceOver.

```bash
cp .env.example .env
docker compose -f dev.docker-compose.yml up --build
```

Guantera queda en `http://localhost:3000`. v10 no tiene migraciones ni cambios en el server.

## Controles automáticos

Los de [v9](../009-kilometraje-actual/quickstart.md#controles-automáticos), con estos cambios:

| Comando o búsqueda | Resultado esperado |
| --- | --- |
| `npm run test:coverage` en `client/` | Todo pasa con 70 % o más: `placeMenu`, `Menu`, `VehicleMenu`, `VehicleActions`, `MileageCard`, `VehiclePage`, `EditPlatePage`, `AccountMenu` sin cambios en sus tests y `GuanteraRouter`, con jest-axe sin excepciones ([research R13](./research.md#r13-pruebas)) |
| `npm test` en `server/` | Pasa igual que en v9: v10 no toca el server |
| `npx jest __tests__/router/GuanteraRouter.addresses.test.tsx` en `client/` | Pasa sin cambios: las mismas 18 direcciones más `*` |
| `sh .husky/pre-commit` desde la raíz, sin nada en el área de preparación | Pasa: ninguna medida fuera de rem ni dirección vieja |
| `git diff HEAD -- client/src/constants/texts.ts` | Solo los cinco textos de [contracts/ui.md](./contracts/ui.md#se-agregan) |
| `grep -rn "account-menu-width\|account-menu-offset\|account-menu-shadow" client/src` | Nada: las tres variables pasaron a `--menu-*` |
| El resto (lint, type-check, build, compose de producción, CI) | Igual que en v9 |

## Datos de prueba

- **Cuenta**: la de Ana de [v9](../009-kilometraje-actual/quickstart.md#datos-de-prueba):
  - AB 123 CD, con 37 services (cuatro páginas) y kilometraje;
  - A 123 BCD, que se puede dejar sin services o agregar otro vehículo sin services para V5.
- **Dos dispositivos**: el celular y la computadora con la misma cuenta. En desarrollo también sirven dos navegadores, o una ventana normal y una privada.
- **Anchos en la computadora**: el modo de dispositivo de DevTools a 320, 390, 768, 1.024 y 1.280 px, o los marcos `<iframe>` de [005]. La letra al 200 % con la configuración de Chrome o la raíz a 32 px en los marcos.

## Escenarios de validación

Cada escenario se hace en el celular y en la computadora, salvo que diga otra cosa.

| # | Qué se comprueba | Cómo | Resultado esperado |
| --- | --- | --- | --- |
| V1 | User Story 1 en la computadora (CA1–CA3, CA11, CA13, FR-001, FR-002, SC-002) | En AB 123 CD, a 1.280 px: mirá la pantalla de arriba abajo, bajá hasta el final, medí con DevTools la distancia de la barra a la tarjeta y a la búsqueda, y la de un botón a otro. Dejá el mouse medio segundo sobre "Más acciones". Usá "Agregar service", "Actualizar kilometraje" y "Descargar libreta" | El orden de FR-001; la tarjeta sin botón; la barra en una fila con los cuatro botones, a 8 px, cada uno del ancho de su texto; solo "Agregar service" azul con fondo; 32 px a la tarjeta y a la búsqueda. Debajo del paginador no hay nada. El globo dice "Más acciones". Cada botón abre lo mismo que en v9, y al cerrar "Actualizar kilometraje" el foco vuelve a ese botón |
| V2 | User Story 1 en el celular y la tablet (CA4, CA5, CL12, SC-003) | En AB 123 CD, a 390 px y en el celular de referencia: mirá la barra, buscá desplazamiento de costado y tocá "Libreta" con "Slow 4G". Con TalkBack o VoiceOver, recorré la barra. Después a 768 px (o una tablet) | 390: fila 1 con "Agregar service" ancho y "Más acciones" a la derecha; fila 2 con "Kilometraje" y "Libreta", mitad y mitad, a 8 px; 24 px a la tarjeta y a la búsqueda; nada se desplaza de costado. Mientras prepara, "Preparando…" en un renglón. El lector dice "Actualizar kilometraje", "Descargar libreta" y "Preparando libreta…". 768: las mismas dos filas, con "Actualizar kilometraje" y "Descargar libreta" |
| V3 | User Story 2: el menú (CA6–CA9, CL5, CL6, CL9, SC-001, SC-004) | Tocá "Más acciones"; mirá el menú y el botón. Elegí "Corregir patente": cerralo con "Cancelar", con la X, con Escape y con Atrás, y una vez guardando. Actualizá la pantalla con la ventana abierta y cerrala. Abrí el menú y elegí "Eliminar vehículo": tocá "Cancelar". Abrí el menú y cerralo con Escape, con Atrás, tocando un lugar vacío, tocando otra vez "Más acciones" y tocando "Agregar service". Hacé todo en la página 3 (`?page=3`) | El menú debajo del botón, alineado a su derecha, con "Corregir patente" y el lápiz en tinta, una línea y "Eliminar vehículo" con el tacho en rojo; el botón con fondo gris claro mientras está abierto. La ventana y la confirmación son las de v9, en `#/vehicles/{vehículo}/edit?page=3`. Al cerrar cualquiera de ellas, el foco está en "Más acciones" (también al guardar y después de actualizar). "Cancelar" no elimina nada. Atrás cierra el menú sin salir, y otro Atrás sale de la pantalla. Tocar "Agregar service" con el menú abierto cierra el menú y abre la ventana con el mismo toque. La página 3 se conserva en todo el recorrido |
| V4 | User Story 4: teclado y lector de pantalla (CA10, CL7, RN3, SC-005) | Solo con el teclado, a 1.280 px y a 390 px: recorré la barra con Tab, abrí "Más acciones" con Enter y con Espacio, movete con las flechas, cerrá con Escape, y con Tab desde el menú abierto. Pasá el mouse sobre "Eliminar vehículo". Con TalkBack y VoiceOver: el botón, el menú y sus opciones | 1.280: el foco pasa por "Agregar service", "Actualizar kilometraje", "Descargar libreta" y "Más acciones", y después la búsqueda. 390: "Agregar service", "Más acciones", "Kilometraje" y "Libreta". Al abrir, el foco en "Corregir patente"; la flecha abajo pasa a "Eliminar vehículo" y vuelve en ronda, salteando la línea. Escape vuelve al botón; Tab cierra y sigue. "Eliminar vehículo" pasa a rojo oscuro con fondo gris claro. El lector dice "Más acciones para AB 123 CD", que abre un menú, y si está abierto o cerrado, y anuncia las dos opciones sin la línea |
| V5 | User Story 3: sin services (CA12, CL13, RN5) | En un vehículo sin services, a 390, 768 y 1.280 px. Cargale el primer service desde "Sin services" | La barra con "Actualizar kilometraje" (texto completo también a 390, ancho en el celular y la tablet, del ancho del texto en la computadora) y "Más acciones"; debajo, "Sin services" con su "Agregar service". Con el primer service, la barra pasa a los cuatro botones |
| V6 | Bordes de la pantalla y letra grande (CL1, CL3, CL10, CL11, CL14, CA14) | Achicá el alto de la ventana (o desplazá) hasta que "Más acciones" quede cerca del borde de abajo, y abrí el menú; desplazá con el menú abierto. A 320 px, abrí el menú. A 320 px con la letra al 200 %, mirá la barra y abrí el menú, y otra vez con el alto achicado a 360 px. A 1.024 px con la letra "Grande" real | Cerca del borde, el menú se abre arriba, completo; al desplazar se mueve con el botón. A 320 px, completo y a 16 px o más de los bordes. Con la letra al 200 %, "Kilometraje" y "Libreta" uno debajo del otro, a todo el ancho; nada se desplaza de costado ni se corta. Con el alto de 360 px, el menú se abre del lado con más lugar y desplazando se ve completo. Con la letra "Grande", la barra sigue el corte en rem: si no entra en una fila, pasa a la siguiente en el mismo orden |
| V7 | Dos menús, dos dispositivos y sin conexión (CL2, CL4, CL8) | Con el menú de la cuenta abierto, tocá "Más acciones", y al revés. Con AB 123 CD abierto en el celular, eliminalo desde la computadora; en el celular, elegí "Corregir patente" y "Guardar". Repetí con otro vehículo y "Eliminar vehículo" → confirmar. Con "Offline", elegí "Eliminar vehículo" y confirmá | Siempre hay un solo menú abierto, y el toque abre el otro. Con el vehículo eliminado: "Corregir patente" abre la ventana de siempre y, al guardar, "Mis vehículos" con "Este vehículo fue eliminado desde otro dispositivo."; "Eliminar vehículo" vuelve a "Mis vehículos" sin mensaje de error. Sin conexión: "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", no se elimina nada y el foco en "Más acciones" |
| V8 | Contraste, alto contraste y tiempos (FR-008, SC-006) | Medí con el verificador de contraste "Eliminar vehículo" con y sin fondo, y el borde de "Más acciones". Con el modo de alto contraste de Windows, la barra y el menú. En el celular de referencia, abrí y cerrá el menú y entrá a AB 123 CD | Texto 4,5 a 1 o más y borde de 3 a 1 o más. En alto contraste se ven los bordes de los botones y del menú, los íconos y la línea. El menú aparece al instante, con su transición de 200 ms o menos. La pantalla del vehículo tarda lo mismo que en v9 |

SC-007 se cumple con V1–V8, en el celular y en la computadora, y con las verificaciones de abajo.

## Verificaciones que vienen de 009

El resto de T046–T116 de [tasks.md de 009](../009-kilometraje-actual/tasks.md), salvo T055, T060, T099 y T108, que ya están hechas. Se hacen sobre v10 con la [guía de 009](../009-kilometraje-actual/quickstart.md), que incluye las de 008 a 002. A cada una le falta lo de su "Cierre (2026-12-12)" (Assumptions de la spec):

- T046–T054: el celular real (Android e iPhone), con el modo avión; dos dispositivos reales; TalkBack y VoiceOver; el modo de alto contraste de Windows; y los tiempos en el celular de referencia;
- T048: el arranque de v9 en producción;
- de 008, como estaban:
  - el celular real y la tablet táctil;
  - TalkBack y VoiceOver;
  - el alto contraste de Windows;
  - el modo oscuro en el celular;
  - la opción de reducir el movimiento del sistema;
  - los tiempos en el celular de referencia y dos dispositivos reales;
  - los 48 px y la letra grande en el celular real;
  - Firefox y Safari, también los cortes en rem en Safari;
  - los gestores de contraseñas y el teclado del celular;
  - las libretas en otro celular;
  - producción real: HTTPS, la cookie, el proxy, las copias en otro disco, el monitoreo y el servicio de emails real en Gmail y en Outlook;
  - la revisión de FR-011 de v2;
  - T069 de 003, el resultado de `nplus1 scan`;
  - el pre-commit, cuando el dueño haga el primer commit de la rama;
- de T059 de 009, el celular de 320 px con la letra al 200 %;
- de T116 de 009, la flecha del filtro por año con la lista abierta en Firefox, Safari y los celulares;
- el hallazgo para decidir: la patente en el registro de PostgreSQL al repetir una patente (de v3).

Donde se pueda, se hacen junto con V1–V8: TalkBack y VoiceOver con V4, la letra "Grande" real y el celular de 320 px con V6, el alto contraste con V8 y dos dispositivos reales con V7.

### Cómo leer los escenarios de v9 a v2 en v10

Las guías anteriores siguen sirviendo. Cambia esto:

| En v9 a v2 | En v10 |
| --- | --- |
| "Corregir patente" y "Eliminar vehículo", al final de la pantalla del vehículo | En el menú "Más acciones" de la barra: tocá "Más acciones" y elegí la opción |
| "Actualizar kilometraje", dentro de la tarjeta del kilometraje | En la barra, al lado de "Agregar service" ("Kilometraje" en el celular) |
| "Agregar service" y "Descargar libreta" uno debajo del otro en el celular, y uno al lado del otro desde 640 px | La barra de RN2: dos filas hasta 1.023 px y una fila desde 1.024 px |
| Al cerrar "Corregir patente" o la confirmación del vehículo, el foco vuelve al botón de abajo | Vuelve a "Más acciones" |
| Seis botones con solo un ícono | Siete, con "Más acciones" |
