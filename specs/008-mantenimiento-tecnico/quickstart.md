# Quickstart: validar Guantera v8, iteración 1

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Contratos**: [direcciones](./contracts/addresses.md) y [medidas](./contracts/units.md) · **Base**: quickstart de [v7](../007-iconos/quickstart.md), [v6](../006-mi-perfil/quickstart.md), [v5](../005-listas-paginadas/quickstart.md), [v4](../004-diseno-busqueda/quickstart.md), [v3](../003-varios-vehiculos/quickstart.md) y [v2](../002-cuentas-sincronizacion/quickstart.md)

Esta guía comprueba la iteración 1 usando la app, como lo haría el dueño (principio 4). No repite los escenarios de la spec: los nombra por su código (CA, CL, SC, RN). También dice cómo hacer, sobre v8, las verificaciones que quedaron pendientes de 007.

## Requisitos y puesta en marcha

Los de [v7](../007-iconos/quickstart.md#requisitos-y-puesta-en-marcha), más:

- Chrome de escritorio, con acceso a Configuración → Aspecto → Tamaño de fuente ("Grande" son 20 px y "Muy pequeña", 9 px);
- `git`, para leer los `.css` del último commit (`git show HEAD:client/src/…`).

```bash
cp .env.example .env
docker compose -f dev.docker-compose.yml up --build
```

Guantera queda en `http://localhost:3000` y los emails en `http://localhost:8025` (Mailpit). No hay migración: la base sigue como en v7.

## Controles automáticos

Los de [v7](../007-iconos/quickstart.md#controles-automáticos), con estos cambios:

| Comando o búsqueda | Resultado esperado |
| --- | --- |
| `npm run test:coverage` en `client/` | Todo pasa con 70 % o más, con `toCurrentAddress`, `LegacyRoute`, cada dirección de RN3 y RN4 montando la app, la primera entrada de R9, el margen del globo y el control de las rutas ([research R14](./research.md#r14-pruebas-sc-001sc-009)) |
| `npm run build` en `client/` | Anotar el peso con gzip del chunk inicial y del CSS, contra los de v7 (111,73 kB y 5,6 kB) |
| `npm run test:coverage` en `server/` | Todo pasa con 70 % o más; `mail.service.test.ts` con los tres enlaces nuevos |
| `npx jest __tests__/router/GuanteraRouter.addresses.test.tsx` en `client/` | Pasa: las rutas son las 17 de RN3 más `*` |
| La búsqueda de medidas de [contracts/units.md](./contracts/units.md#control-automático) | Nada |
| Las dos búsquedas de direcciones de [contracts/addresses.md](./contracts/addresses.md#controles-automáticos) | Nada |
| `sh .husky/pre-commit` desde la raíz, sin nada en el área de preparación | Pasa |
| `git diff HEAD -- client/src/constants/texts.ts` | Nada (SC-008) |
| `git diff HEAD -- server/src/constants/emails.constant.ts` | Solo los tres caminos de los enlaces (RN5) |
| El trabajo "Convenciones" de CI, en el pull request | Pasa, junto con "Client", "Server", "Sin comentarios" y "Docker Build" |
| `nplus1 scan` | Se corre otra vez (T069 de 003). La iteración no toca la API; si sigue sin ver las rutas de `/api`, se anota como en 007 |

## Datos de prueba

- **Cuentas y vehículos**: los de [v7](../007-iconos/quickstart.md#datos-de-prueba). Ana tiene AB 123 CD con 37 services (4 páginas, con services de 2019 y de 2024), AC 456 EF y A 123 BCD. Beto tiene 20 vehículos (2 páginas de "Mis vehículos"). Anotá el número de AB 123 CD: es el que se ve en la dirección al entrar. Abajo se llama `{AB}`.
- **Un vehículo de otra cuenta**: el número de uno de Beto, para CL3. Abajo se llama `{Beto}`.
- **Emails enviados antes del cambio** (RN5):
  - **Confirmación y cambio de email** (vencen en 24 horas): antes de empezar a implementar, con v7 corriendo, creá `antes@mail.com` sin confirmarla y pedí desde "Mi perfil" de Ana el cambio a `ana.antes@mail.com`. Los dos emails quedan en Mailpit con `#/confirmar-email/…` y `#/confirmar-nuevo-email/…`, y la base sigue con sus códigos.
  - **Recuperación** (vence en 1 hora): pedila con v8 y, en la barra del navegador, cambiá `#/reset-password/` por `#/contrasena-nueva/`, con el mismo código. Es lo mismo que un email de antes, porque el código no depende de la dirección. Si querés uno real, pedilo con v7 (`git stash`, reconstruir) y abrilo con v8 antes de la hora.
  - **Usados o vencidos** (CL2): abrí dos veces cada uno, como en V4 de v6.

## Escenarios de validación

Cada escenario se hace en el celular y en la computadora, salvo que diga otra cosa.

| # | Qué se comprueba | Cómo | Resultado esperado |
| --- | --- | --- | --- |
| V1 | User Story 1: cada pantalla con su dirección en inglés (CA6, CA12–CA16, FR-004, FR-008, FR-009, SC-004, SC-007) | Con la sesión de Ana, recorré "Mis vehículos", AB 123 CD, sus ventanas ("Agregar service", "Editar service", "Corregir patente"), "Agregar vehículo", "Mi perfil" y sus tres ventanas. Sin sesión, las cuatro pantallas sin sesión. En AB 123 CD, pasá a la página 2 y elegí 2024; en "Mis vehículos" de Beto, la página 2. En cada una, actualizá. Con "Editar service" abierta, tocá Atrás y después Adelante. Abrí `#/` con y sin sesión, y `#/cualquier-cosa` y `#/vehicles/{Beto}` con sesión | Cada barra del navegador termina en la dirección de la tabla de [contracts/addresses.md](./contracts/addresses.md#direcciones-nuevas-rn3), sin barra al final: `#/vehicles/{AB}?page=2&year=2024` y `#/vehicles?page=2` para las páginas. Al actualizar, la misma pantalla, ventana, página y año. Atrás cierra la ventana y Adelante la abre. `#/` lleva a `#/vehicles` con sesión y a `#/login` sin sesión, y Atrás no vuelve a `#/`. `#/cualquier-cosa` hace lo mismo. `#/vehicles/{Beto}` muestra "No encontramos lo que buscás." |
| V2 | User Story 2: los favoritos de antes (CA7–CA9, CL1, CL3, CL6–CL12, FR-005, SC-005) | Con sesión y sin sesión, abrí en una pestaña nueva cada dirección vieja de la [tabla de RN4](./contracts/addresses.md#direcciones-viejas-rn4), con `{AB}` y un service de AB 123 CD. Repetí `#/vehiculos/{AB}?pagina=3&anio=2019`, `#/iniciar-sesion/`, `#/vehicles?pagina=2`, `#/?pagina=2`, `#/eliminar-cuenta` y `#/vehiculos/{Beto}`. Con Guantera abierta en `#/vehicles`, escribí `#/perfil` en la barra y tocá Atrás. Abrí `#/vehiculos/{AB}/services/nuevo` y `#/perfil/contrasena` en una pestaña nueva y tocá "Cancelar"; repetí con la X y con Escape | Cada una muestra la pantalla o ventana de su dirección nueva, con la dirección nueva en la barra. Sin sesión, "Iniciá sesión" en `#/login`, y al entrar, "Mis vehículos" (CL6). Con sesión, las pantallas sin sesión llevan a "Mis vehículos" (CL11). La página 3 con 2019 en `#/vehicles/{AB}?page=3&year=2019`. `#/eliminar-cuenta` lleva a `#/vehicles` o `#/login` (CL7). `#/vehiculos/{Beto}` muestra "No encontramos lo que buscás." en `#/vehicles/{Beto}` (CL3). Atrás vuelve a "Mis vehículos", nunca a `#/perfil` (CL12). "Cancelar", la X y Escape cierran la ventana y dejan la pantalla de abajo, sin salir de Guantera ([R9](./research.md#r9-primera-entrada-y-goback-us2-escenario-3-ca9-ca13)) |
| V3 | Los enlaces de los emails (CA5, CA10, CA11, CL2, CL9, CL13, FR-006, SC-006) | Abrí los emails de antes de "Datos de prueba". Después pedí desde v8 una confirmación (cuenta nueva), una recuperación y un cambio de email, y abrí sus enlaces. Abrí otra vez los enlaces ya usados. Abrí el enlace viejo de confirmación con la sesión de Beto iniciada. Abrí `#/confirma-tu-email` y `#/verify-email` desde un favorito | Los enlaces de antes llevan a `#/verify-email/confirm/…`, `#/reset-password/…` y `#/verify-email-change/…` y funcionan como en v2 y v6: la contraseña nueva se guarda y los emails cambian. Los emails nuevos traen esas direcciones y el resto del texto igual que en v7 (comparalos en Mailpit). Los usados muestran "Este enlace ya no sirve" en la dirección nueva. Con la sesión de Beto, lo mismo que en v2 con el enlace nuevo. "Confirmá tu email" sin un email recién cargado lleva a "Iniciá sesión" |
| V4 | User Story 3: se ve igual al píxel (CA1, CA2, FR-003, SC-001) | En Chrome de escritorio, con el procedimiento de [research R13](./research.md#r13-se-ve-igual-al-píxel-fr-003-sc-001-sc-002-sc-003-cl4-cl5): marcos de 390, 768 y 1.440 px; en cada uno, todas las pantallas, ventanas, confirmaciones, estados ("No se pudo cargar.", sin resultados, sin services, "No encontramos lo que buscás.") y pantallas sin sesión, medidas con el CSS nuevo y con el del último commit. Primero con la letra normal y después con "Grande" | Cero diferencias en la posición y el tamaño de cada elemento que se pinta y de cada renglón de texto. Solo cambia la dirección. Anotar cuántas combinaciones de pantalla, ancho y letra se midieron |
| V5 | Cortes y letra grande (CA3, CA4, CL4, CL5, SC-002, SC-003) | Con la letra en "Grande" (configuración real), achicá la ventana de Chrome hasta 700 px y agrandala de a poco hasta 1.400, mirando "Mis vehículos" de Beto. Repetí con la letra normal desde 500 px. En un marco de 320 px con la letra al 200 %, recorré lo de V4. Con la letra en "Muy pequeña", recorré "Mis vehículos" y AB 123 CD. Con la letra normal, Ctrl + hasta 200 % y Ctrl − hasta 50 % | Con "Grande", 1 columna hasta 799 px, 2 desde 800 y 3 desde 1.280. Con la letra normal, 2 desde 640 y 3 desde 1.024. Al 200 % en 320 px, lo mismo que en V6 de v7: nada se desplaza de costado, "Página X de Y" arriba de las flechas, el ojo debajo del campo angosto. Con "Muy pequeña" todo se achica en proporción y los bordes se ven. El zoom agranda y achica todo, bordes incluidos |
| V6 | El globo con otra letra (FR-003, RN6) | Con mouse y la letra normal, abrí el globo del tacho del último service de una página con la ventana angosta, de modo que quede pegado al borde derecho. Medí la distancia del globo al borde. Repetí con "Grande" | 8 px con la letra normal y 10 px con "Grande". El globo sigue entero y del lado que corresponde, como en v7 |
| V7 | Los textos no cambian (CA16, FR-007, RN6, SC-008) | Recorré V1 y V3 junto a capturas de v7, o compará `texts.ts` y los emails con el último commit | Ningún texto nuevo, cambiado ni en inglés. La dirección es lo único en inglés |
| V8 | Los controles fallan cuando deben (FR-011) | Sin commitear: sumá `margin: 1px;` a un `.css` y corré `sh .husky/pre-commit` desde la raíz; deshacelo. Repetí con `2em` en un `@container`, con un `<Link to="/vehiculos/1">` en una pantalla, con `"/#/contrasena-nueva/"` en el server y con una `<Route path="/garage">` en `GuanteraRouter` | Cada uno hace fallar el commit y muestra el archivo y el renglón (o, para la ruta, el test con la dirección de más). Sin los cambios, pasa |

SC-009 se cumple con V1–V8, en el celular y en la computadora, y con las verificaciones de abajo.

## Verificaciones que vienen de 007

T059–T117 de [tasks.md de 007](../007-iconos/tasks.md) se hacen sobre v8 con la [guía de 007](../007-iconos/quickstart.md), que incluye las de 006, 005, 004, 003 y 002, con lo que les falta según "Pasa a la próxima spec" (Assumptions de la spec):

- el celular real (Android e iPhone) y la tablet táctil, con Atrás de Android y el gesto de Atrás;
- TalkBack y VoiceOver;
- el modo de alto contraste de Windows y el modo oscuro;
- el throttling real ("Slow 4G" y sin conexión) y la opción de reducir el movimiento del sistema;
- los tiempos en el celular de referencia;
- dos dispositivos reales;
- los 48 px con pantalla táctil y la letra grande del celular;
- Firefox, Safari y Edge, y la opción "Grande" real de los navegadores: con Safari, también los cortes de V5, por el error viejo con `rem` ([R2](./research.md#r2-cortes-de-pantalla-y-de-contenedor-en-rem-fr-001-fr-002-rn1-rn2));
- Lighthouse;
- los gestores de contraseñas y el teclado del celular;
- las libretas, revisadas con Acrobat Reader, en otro celular y en otra computadora sin las tipografías;
- producción real: HTTPS y la redirección de `http://`, la cookie segura, el proxy, las copias, el monitoreo y el servicio de emails real en Gmail y en Outlook, con un enlace enviado antes de publicar v8 y abierto después;
- la prueba de 1.000 dueños;
- la revisión de FR-011 de v2;
- la revisión antes de cada commit;
- T069 de v3: el resultado de `nplus1 scan`;
- la flecha del filtro por año con la lista abierta, en Chrome y Edge, en Firefox y Safari, y en el celular real.

### Cómo leer los escenarios de v7 a v2 en v8

Las guías anteriores escriben las direcciones viejas. Abiertas tal cual, llevan a las nuevas (V2), así que se pueden seguir; lo que se ve en la barra es la dirección nueva.

| En v7 a v2 | En v8 |
| --- | --- |
| "Mis vehículos" en `#/` | `#/vehicles` |
| `#/vehiculos/…`, `#/perfil/…`, `#/iniciar-sesion` y las demás | La dirección nueva de la [tabla de RN4](./contracts/addresses.md#direcciones-viejas-rn4) |
| `?pagina=N` y `?anio=AAAA` | `?page=N` y `?year=AAAA` |
| Los enlaces de los emails, `#/confirmar-email/…`, `#/contrasena-nueva/…` y `#/confirmar-nuevo-email/…` | `#/verify-email/confirm/…`, `#/reset-password/…` y `#/verify-email-change/…` |
| El globo a 8 px del borde de la ventana | 8 px con la letra normal; crece con la letra |
