# Feature Specification: Guantera v9 — Kilometraje actual

**Feature Branch**: `009-kilometraje-actual`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "Especificación: Guantera v9. Permite cargar el kilometraje actual de cada vehículo, con la fecha en que se actualizó. Se actualiza a mano desde la pantalla del vehículo, y también sube solo cuando se carga un service con más kilómetros. Se ve en la pantalla del vehículo, en su tarjeta de "Mis vehículos" y en la portada de la libreta. Incluye objetivo, usuarios, HU1–HU4, RF1–RF6, RN1–RN8, CA1–CA18, CL1–CL8, los cambios sobre v1 a v8 y lo que queda fuera de alcance."

**Base**: esta spec cambia [Guantera v1](../001-libreta-services/spec.md), [Guantera v2](../002-cuentas-sincronizacion/spec.md), [Guantera v3](../003-varios-vehiculos/spec.md), [Guantera v4](../004-diseno-busqueda/spec.md), [Guantera v7](../007-iconos/spec.md) y [Guantera v8](../008-mantenimiento-tecnico/spec.md), y deja como están [Guantera v5](../005-listas-paginadas/spec.md) y [Guantera v6](../006-mi-perfil/spec.md). Todo lo de v1 a v8 sigue vigente salvo lo que indica la sección [Cambios sobre v1 a v8](#cambios-sobre-v1-a-v8). Las referencias a las otras specs dicen siempre "de v1" a "de v8" (por ejemplo, "RN3 de v1"). Sin esa aclaración, el número es de esta spec.

Como en v4 a v8, las medidas en px corresponden al tamaño de letra normal del navegador, que es de 16 px, y "celular", "tablet" y "computadora" son los anchos de pantalla de RN3 de v4. Los colores son los de RN1 de v4. Las direcciones se escriben como se ven después del "#" de la barra del navegador, como en v8.

## Clarifications

### Session 2026-12-08

Preguntas hechas antes de redactar la spec, a pedido del dueño.

- Q: Si el dueño bajó el kilometraje a mano (por ejemplo, a 40.000 km porque cambió el cuentakilómetros) y después edita solo el texto o el costo de un service viejo de 55.000 km, ¿el kilometraje vuelve a subir a 55.000? Leída al pie de la letra, RN3 de la descripción dice que sí. → A: No. Al editar un service, el kilometraje actual sube solo si la edición cambia los kilómetros del service y los nuevos superan al actual. Editar la fecha, "Qué se hizo" o el costo no lo toca. Al agregar un service se compara siempre. Queda en RN3, CL3, CL4, CL9 y el escenario 5 de la User Story 2.
- Q: Los vehículos que ya existen antes de v9 arrancan con los kilómetros del service de más kilómetros y la fecha de ese service. Si hay dos o más services con esos mismos kilómetros y fechas distintas, ¿qué fecha toma? → A: La más reciente de esos services, que es la última vez que se sabe que el vehículo tenía esos kilómetros. Queda en FR-008, CL10 y el escenario 6 de la User Story 2.
- Q: En la pantalla del vehículo, ¿el bloque del kilometraje actual va dentro de una tarjeta con borde o suelto, como las líneas de la patente? → A: En una tarjeta, como las de "Mi perfil": fondo blanco, borde gris y las esquinas de las tarjetas (RN7 de v4). Así agrupa el dato con su botón y no se mezcla con "3 services" y "Último: …", que también son grises de 14 px. Queda en RN4.
- Q: (se volvió a hacer el 2026-12-09, porque la primera vez traía un dato equivocado sobre la tarjeta de service) En la tarjeta de cada vehículo de "Mis vehículos", la descripción pide "52.300 km" en 16 px semibold con dígitos de ancho fijo. La fecha y el costo de la tarjeta de service tienen ese mismo estilo y pasan a 18 px desde 1.024 px de ancho, y la patente de la tarjeta de vehículo también crece ahí. ¿El "52.300 km" de la tarjeta de vehículo crece a 18 px en la computadora? → A: Sí. Mide 16 px en el celular y la tablet y 18 px desde 1.024 px, igual que la fecha y el costo de la tarjeta de service. En la pantalla del vehículo, el valor queda en 18 px en todos los anchos. Queda en RN5.

### Session 2026-12-09

Preguntas de `/speckit-clarify`.

- Q: En la primera respuesta del 2026-12-08, la nota del dueño quedó cortada ("en este caso,"). ¿La regla de editar un service queda así o le falta algo? → A: Queda así. Al editar, el kilometraje actual sube solo si la edición cambia los kilómetros del service y los nuevos superan al actual. Editar la fecha, "Qué se hizo" o el costo nunca lo toca. RN3, CL3, CL4 y CL9 no cambian.
- Q: Cuando un service sube solo el kilometraje actual, ¿el aviso de abajo también lo dice? → A: No. Se ve el aviso de siempre, "Service guardado." o "Service actualizado.", sin textos nuevos. El valor nuevo se ve en la tarjeta del kilometraje y en "Mis vehículos". Queda en RN3 y en el escenario 1 de la User Story 2.
- Q: El botón de texto "Actualizar kilometraje" va solo, abajo de su tarjeta. ¿Va subrayado siempre o solo al pasar el mouse? → A: Siempre, como "Limpiar filtros", según el criterio de subrayado de v5, y solo debajo del texto, no del lápiz (RN4 de v7). Queda en RN4.
- Q: Sin kilometraje cargado, ¿cómo se ve "Sin cargar", que ocupa el lugar del valor y de la fecha? → A: En gris #5C6370 de 14 px, como la etiqueta y la fecha: se lee como que todavía no hay dato, y no suma un estilo nuevo. Queda en RN4.

### Session 2026-12-09 (análisis)

Hallazgo de `/speckit-analyze`.

- Q: Desde v9, todo vehículo con services tiene kilometraje, así que CA15 (un vehículo con services y sin kilometraje) no se puede dar usando la app, y el principio 4 de la constitución pide que cada criterio se compruebe así. ¿Qué pasa con CA15? → A: CA15 pasa a decir que toda libreta de un vehículo con services lleva la línea del kilometraje. La portada sin kilometraje sigue en RN6 como regla, sin ser un criterio de aceptación. Queda en el escenario 2 de la User Story 4, RN6 y SC-005.

## User Scenarios & Testing _(mandatory)_

### Contexto y usuarios

Hoy Guantera solo conoce los kilómetros de cada service. Para saber cuántos kilómetros tiene el vehículo ahora, el dueño tiene que mirar el último service, que puede ser de hace meses. Así no sabe cuánto anduvo desde el último service ni puede mostrarle a un comprador el kilometraje real.

Guantera v9 permite cargar el kilometraje actual de cada vehículo, que cambia día a día. El dueño lo actualiza a mano cuando quiere, y también sube solo cuando se carga un service con más kilómetros.

- **Dueño de vehículos**: el mismo de v8. Lee el kilometraje en el tablero y lo carga desde el celular, muchas veces de pasada.
- **Quien recibe la libreta**: el mismo de v1. Ahora también ve el kilometraje actual en la portada.

Usos reales:

- Carga nafta, mira el tablero y actualiza el kilometraje en dos toques: 52.300 km.
- Sale del taller y carga el service a 55.000 km. El kilometraje actual pasa solo a 55.000 km, sin cargarlo dos veces.
- Le manda la libreta a un comprador, y la portada dice cuántos kilómetros tiene el auto y a qué fecha.

### User Story 1 - Cargar el kilometraje a mano (Priority: P1)

(HU1) Desde la pantalla de un vehículo, el dueño toca "Actualizar kilometraje", escribe lo que marca el tablero y guarda. La pantalla muestra el valor nuevo con la fecha de hoy.

**Why this priority**: Es el corazón de v9. Sin esto no hay kilometraje actual para mostrar en "Mis vehículos" ni en la libreta, y los vehículos sin services no tendrían cómo cargarlo.

**Independent Test**: En un vehículo sin services, cargar un kilometraje, volver a abrir la ventana, cambiarlo por uno menor, guardar el mismo número otro día y probar los errores del campo, sin conexión y desde dos dispositivos.

**Acceptance Scenarios**:

1. **Dado** un vehículo sin services ni kilometraje, **cuando** se abre su pantalla, **entonces** debajo de la patente, la cantidad de services y el último service hay una tarjeta con "Kilometraje actual", "Sin cargar" y el botón "Actualizar kilometraje", con un lápiz. _(CA1, RN4)_
2. **Dado** esa pantalla, **cuando** se toca "Actualizar kilometraje", **entonces** se abre la ventana "Actualizar kilometraje", a pantalla completa en el celular y centrada en la tablet y en la computadora, con la dirección `#/vehicles/{vehículo}/mileage`. El campo "Kilometraje actual" está vacío, tiene el foco, lleva "km" fijo adentro y debajo la pista "Lo que marca hoy el tablero.". _(CA7, RN2)_
3. **Dado** la ventana, **cuando** se escribe 52300 y se toca "Guardar", **entonces** la ventana se cierra, aparece el aviso "Kilometraje actualizado." y la tarjeta muestra "52.300 km" y "Actualizado el" con la fecha de hoy. El foco vuelve a "Actualizar kilometraje". _(CA2, RN2)_
4. **Dado** un vehículo con 52.300 km actuales, **cuando** se vuelve a abrir la ventana, **entonces** el campo viene con "52.300". _(CA3, RN2)_
5. **Dado** la ventana, **cuando** se guarda "52,5", **entonces** debajo del campo aparece "El kilometraje tiene que ser un número entero, sin decimales." y no se guarda nada. Con 2.000.001 aparece "El kilometraje no puede superar los 2.000.000 km.", y con el campo vacío, "Ingresá el kilometraje.". _(CA4, CL5, RN2)_
6. **Dado** un vehículo con 52.300 km actuales, **cuando** se guarda 40.000, **entonces** se guarda 40.000, sin ningún aviso extra. _(CA5, CL1, RN2)_
7. **Dado** un vehículo con 52.300 km actualizados el 08/12/2026, **cuando** el 10/12/2026 se guarda otra vez 52.300, **entonces** la tarjeta sigue en "52.300 km" y pasa a "Actualizado el 10/12/2026", con el aviso "Kilometraje actualizado.". _(CA6, RN2)_
8. **Dado** la ventana con 52.300 escrito, **cuando** se pierde la conexión y se toca "Guardar", **entonces** aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", la ventana sigue abierta y el número escrito no se borra. _(CL7, FR-009)_
9. **Dado** la ventana abierta en el celular y el vehículo eliminado desde la computadora, **cuando** se toca "Guardar", **entonces** se vuelve a "Mis vehículos" con "Este vehículo fue eliminado desde otro dispositivo.", y el vehículo ya no está. _(RN7)_
10. **Dado** la ventana mientras guarda, **cuando** se toca la X o "Cancelar" o se aprieta Escape, **entonces** no pasa nada hasta que termina de guardar, como en las demás ventanas (CL2 de v7). _(RN2)_

---

### User Story 2 - El kilometraje sube solo con un service (Priority: P1)

(HU3) Al cargar o corregir un service con más kilómetros que el kilometraje actual, el kilometraje actual pasa a ser el del service, con su fecha. El dueño no tiene que escribirlo dos veces.

**Why this priority**: Es lo que hace que el dato esté al día sin trabajo extra, y lo que llena el kilometraje de los vehículos que ya tienen services.

**Independent Test**: En un vehículo con kilometraje cargado, agregar services con más y con menos kilómetros, editar sus kilómetros y otros datos, eliminarlos, y revisar un vehículo que ya tenía services antes de v9.

**Acceptance Scenarios**:

1. **Dado** un vehículo con 52.300 km actuales, **cuando** se carga un service del 10/12/2026 a 55.000 km, **entonces** la tarjeta muestra "55.000 km" y "Actualizado el 10/12/2026". El aviso es el de siempre, "Service guardado.". _(CA8, RN3)_
2. **Dado** un vehículo con 52.300 km actuales, **cuando** se carga un service del 15/03/2026 a 45.000 km, **entonces** el kilometraje actual sigue en 52.300 km, con su fecha. _(CA9, RN3)_
3. **Dado** el vehículo del escenario 1, **cuando** se elimina el service de 55.000 km, **entonces** el kilometraje actual sigue en 55.000 km, con la fecha 10/12/2026. _(CA10, RN3)_
4. **Dado** un vehículo sin kilometraje cargado, **cuando** se carga su primer service, del 05/11/2026 a 30.000 km, **entonces** el kilometraje actual pasa a 30.000 km, actualizado el 05/11/2026. _(CA11, RN3)_
5. **Dado** un vehículo con 40.000 km cargados a mano y un service viejo de 55.000 km, **cuando** se edita ese service y solo se cambia "Qué se hizo", **entonces** el kilometraje actual sigue en 40.000 km. Si en cambio se le cambian los kilómetros a 55.100, pasa a 55.100 km con la fecha de ese service. _(CL3, CL4, aclaración del 2026-12-08)_
6. **Dado** un vehículo que antes de v9 tenía services de 30.000, 45.000 y 45.000 km, los dos últimos del 15/03/2026 y del 20/04/2026, **cuando** se abre su pantalla con v9, **entonces** muestra "45.000 km" y "Actualizado el 20/04/2026". Un vehículo que antes de v9 no tenía services muestra "Sin cargar". _(CA12, FR-008, CL10)_

---

### User Story 3 - Ver el kilometraje de cada vehículo en "Mis vehículos" (Priority: P2)

(HU2) En "Mis vehículos", cada tarjeta muestra el kilometraje actual debajo de la patente, sin entrar al vehículo.

**Why this priority**: Es la vista rápida para quien tiene varios vehículos. Depende de que el kilometraje ya exista (User Stories 1 y 2).

**Independent Test**: En una cuenta con vehículos con y sin kilometraje, mirar "Mis vehículos" en el celular y en la computadora, con el lector de pantalla y con la letra al 200 %. Actualizar el kilometraje en un dispositivo y mirarlo en otro.

**Acceptance Scenarios**:

1. **Dado** un vehículo con 52.300 km actuales, **cuando** se mira su tarjeta en "Mis vehículos", **entonces** debajo de la chapa dice "52.300 km", en semibold, y debajo siguen la cantidad de services y el último service, como en v4. No muestra la fecha. _(CA13, RN5)_
2. **Dado** un vehículo sin kilometraje cargado, **cuando** se mira su tarjeta, **entonces** no tiene esa línea, y la cantidad de services va justo debajo de la chapa, como en v8. _(CA13, RN5)_
3. **Dado** TalkBack o VoiceOver, **cuando** se llega a la tarjeta del vehículo con 52.300 km, **entonces** se anuncia "Kilometraje actual: 52.300 km" entre la patente y la cantidad de services. _(RN5)_
4. **Dado** el kilometraje actualizado en el celular, **cuando** se actualiza "Mis vehículos" o la pantalla del vehículo en la computadora, **entonces** se ve el valor nuevo. _(CA16)_
5. **Dado** una cuenta con 20 vehículos con kilometraje cargado y 100 services cada uno, **cuando** se abre "Mis vehículos", **entonces** aparece en menos de 1 segundo, como en RN4 de v3. _(CA18, RN8)_

---

### User Story 4 - El kilometraje en la libreta (Priority: P2)

(HU4) La portada de la libreta dice cuántos kilómetros tiene el vehículo y a qué fecha, para que lo vea quien la recibe.

**Why this priority**: Es lo que le da valor al dato frente a un comprador. Depende de que el kilometraje ya exista.

**Independent Test**: Descargar la libreta de dos vehículos con services, uno que ya los tenía antes de v9 y otro con el kilometraje cargado a mano, y comparar sus portadas con la de v8.

**Acceptance Scenarios**:

1. **Dado** un vehículo con 52.300 km actualizados el 08/12/2026, **cuando** se descarga la libreta, **entonces** la portada dice, debajo de la patente, "Kilometraje actual: 52.300 km, al 08/12/2026". El resto de la libreta es igual que en v8. _(CA14, RN6)_
2. **Dado** un vehículo con services, **cuando** se descarga la libreta, **entonces** la portada siempre tiene la línea del kilometraje, porque desde v9 todo vehículo con services lo tiene (RN3, FR-008). Fuera de esa línea, es igual a la de v8. _(CA15, RN6)_
3. **Dado** el kilometraje actualizado en otro dispositivo, sin actualizar la pantalla, **cuando** se descarga la libreta, **entonces** la portada trae el kilometraje guardado en la cuenta, como dice RN7 de v2. _(RN6)_

---

### User Story 5 - Con muchos dueños, dos dispositivos y la letra grande (Priority: P3)

Los casos menos frecuentes funcionan igual que el resto de Guantera.

**Why this priority**: Son reglas que ya rigen en v2 a v8, aplicadas a la acción nueva.

**Independent Test**: Correr la prueba de 1.000 dueños con la acción nueva, actualizar desde dos dispositivos a la vez y recorrer la tarjeta y la ventana con la letra al 200 % en un celular de 320 px.

**Acceptance Scenarios**:

1. **Dado** la prueba de 1.000 dueños simultáneos de CA17 de v2, **cuando** cada vuelta suma actualizar el kilometraje, **entonces** el 95 % de las veces guardar el kilometraje tarda menos de 1 segundo, ninguna acción termina en error y ningún dueño ve datos de otro. _(CA17, RN8)_
2. **Dado** el mismo vehículo abierto en el celular y en la computadora, **cuando** se guarda 52.300 en uno y enseguida 52.400 en el otro, **entonces** queda 52.400, el último que se guardó. _(CL6, RN7)_
3. **Dado** un celular de 320 px con la letra al 200 %, **cuando** se mira la tarjeta del kilometraje y se usa la ventana, **entonces** nada se desplaza de costado ni se tapa, y "2.000.000 km" y "Actualizado el 08/12/2026" no se parten en cualquier letra. _(CL11, FR-010)_

---

### Edge Cases

Los casos CL1 a CL8 son los de la descripción. Del CL9 en adelante salen de las aclaraciones y los supuestos.

- **CL1** — Se carga a mano un número menor que el actual: se acepta, sin aviso, porque el cuentakilómetros pudo haberse cambiado (RN2).
- **CL2** — Se carga un service viejo con más kilómetros que el actual y una fecha anterior a la del kilometraje actual: el kilometraje sube igual al del service, y la fecha pasa a ser la del service, aunque sea anterior. Los datos se contradicen, y gana el número mayor (RN3).
- **CL3** — Se edita un service y se le suben los kilómetros por encima del actual: el kilometraje actual sube, con la fecha del service (RN3).
- **CL4** — Se edita un service y se le bajan los kilómetros: el kilometraje actual no baja, aunque ese service haya sido el que lo hizo subir.
- **CL5** — Se borra el número y se guarda vacío: aparece "Ingresá el kilometraje." y no se guarda (RN3 de v1).
- **CL6** — Se actualiza a mano desde dos dispositivos a la vez: queda el último que se guardó (RN7).
- **CL7** — Se pierde la conexión al guardar: aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo." y el número escrito no se borra, como en CA18 de v2.
- **CL8** — Se corrige la patente: el kilometraje actual y su fecha se mantienen.
- **CL9** — Se edita solo la fecha, "Qué se hizo" o el costo de un service con más kilómetros que el actual: el kilometraje actual no cambia. Tampoco cambia su fecha si ese service fue el que lo hizo subir: queda la fecha que tenía el service cuando lo hizo subir (aclaración del 2026-12-08).
- **CL10** — Antes de v9, un vehículo tiene dos o más services con los mismos kilómetros, los más altos, y fechas distintas: arranca con esos kilómetros y la fecha más reciente de esos services (aclaración del 2026-12-08).
- **CL11** — La letra está al 200 % en un celular de 320 px: la tarjeta del kilometraje pasa de renglón donde haga falta, y los valores y las fechas no se parten en cualquier letra, como las fechas desde v5. La ventana se ve como las demás ventanas con la letra grande.
- **CL12** — Se agrega un service con los mismos kilómetros que el actual: el kilometraje actual no cambia, ni su fecha (RN3).
- **CL13** — Al mismo tiempo, se actualiza el kilometraje a mano en un dispositivo y se carga un service con más kilómetros en otro: cada cambio se aplica sobre lo que hay guardado en ese momento. Si el service llega primero y la carga a mano después, queda la carga a mano. Si la carga a mano llega primero, el service lo sube si tiene más kilómetros (RN7).
- **CL14** — Se abre `#/vehicles/{vehículo}/mileage` de un vehículo que no existe o que se eliminó: se ve "No encontramos lo que buscás.", como con las demás ventanas de un vehículo.
- **CL15** — Se abre la ventana desde su dirección, por ejemplo al actualizar la pantalla con la ventana abierta: se abre sobre la pantalla del vehículo, con el campo completo con el kilometraje guardado, como las demás ventanas (FR-005 de v4).
- **CL16** — Se toca "Cancelar", la X, Escape o Atrás con un número escrito: la ventana se cierra sin guardar y sin pedir confirmación, como las demás ventanas.
- **CL17** — Se agrega un service a 0 km en un vehículo sin kilometraje cargado: el kilometraje actual pasa a 0 km, con la fecha del service, porque el vehículo no tenía ninguno (RN3).

## Requirements _(mandatory)_

### Cambios sobre v1 a v8

Todo lo de v1 a v8 se mantiene igual, salvo lo de esta tabla.

| Antes | En v9 |
| --- | --- |
| RN7 de v1: la portada lleva "Guantera", "Libreta de services", la patente, "Descargada el DD/MM/AAAA" y la cantidad de services, y "la libreta no incluye ningún otro dato". | La portada suma, debajo de la patente, "Kilometraje actual: 52.300 km, al 08/12/2026", si el vehículo tiene kilometraje cargado (RN6). La libreta no incluye ningún otro dato además de este. |
| FR-004 de v4: la pantalla del vehículo muestra "Mis vehículos", la patente con la cantidad y el último service, los botones, la búsqueda y el filtro, las tarjetas de los services y, al final, "Corregir patente" y "Eliminar vehículo". | Entre la patente, con la cantidad y el último service, y los botones "Agregar service" y "Descargar libreta", se suma la tarjeta del kilometraje actual (FR-002, RN4). Sin services, la tarjeta va entre la patente y el estado "Sin services". |
| RN7 de v4: la tarjeta de vehículo muestra la chapa, la cantidad de services, el último service y la flecha. | Suma el kilometraje actual entre la chapa y la cantidad de services, si el vehículo lo tiene (FR-005, RN5). |
| RN7 de v4: hay tarjetas de vehículo y de service. | Se suma la tarjeta del kilometraje actual, en la pantalla del vehículo, con el mismo fondo, borde y esquinas (RN4). |
| FR-005 de v4, FR-010 de v6 y FR-005 de v7: siete ventanas, todas con la X. | Se suma la ventana "Actualizar kilometraje", que se comporta como las otras siete: la X, "Cancelar", Escape y Atrás, y mientras se guarda ninguno la cierra (FR-003, RN2). |
| FR-014 y RN10 de v4, con FR-012 de v6: siete avisos. | Se suma "Kilometraje actualizado." (FR-007). |
| RN4 de v7: tabla de íconos con texto. | Se suma `pencil` en "Actualizar kilometraje", en la pantalla del vehículo. "Kilometraje actual", su valor y su fecha no llevan íconos, porque son datos y títulos (RN2 de v7). |
| RN3 de v8: tabla de direcciones. | Se suma `#/vehicles/{vehículo}/mileage` para "Actualizar kilometraje" (FR-003). No tiene dirección vieja, porque la ventana no existía en v7, así que RN4 de v8 no cambia. |
| RN7 de v2 y RN5 de v3: las reglas de cambios desde dos dispositivos nombran cargar, editar o eliminar un service, corregir la patente y descargar la libreta. | Suman actualizar el kilometraje (RN7). |
| RN8 de v2 y el perfil de la prueba de 1.000 dueños (Assumptions de v2, v3, v5 y v6). | Guardar el kilometraje es una acción más de RN8 de v2, y la prueba la suma en cada vuelta (RN8). |
| Fuera de alcance de v1 a v8: "otros datos del vehículo" y "cambiar el contenido de la libreta". | Entra solo el kilometraje actual, con su fecha, como dato del vehículo y en la portada de la libreta. Los demás datos del vehículo y los demás cambios a la libreta siguen afuera. |
| Datos de v8: los vehículos no tienen kilometraje propio. | Los que tienen services arrancan con el del service de más kilómetros y la fecha de ese service. Los que no tienen services arrancan sin kilometraje cargado (FR-008). |
| Verificaciones pendientes de v8: T046–T050 y T052–T112 de su `tasks.md`, salvo T065, T069, T078, T093 y T101, que ya están hechas. | Pasan a esta versión (Assumptions). |

### Functional Requirements

**Kilometraje actual**

- **FR-001** _(RF1)_: Cada vehículo debe tener un kilometraje actual y la fecha en que se actualizó por última vez, o ninguno de los dos si nunca se cargó (RN1).
- **FR-002** _(RF2)_: La pantalla de un vehículo debe mostrar la tarjeta del kilometraje actual, con su valor y su fecha, o "Sin cargar", y el botón "Actualizar kilometraje" (RN4).
- **FR-003** _(RF3)_: "Actualizar kilometraje" debe abrir la ventana para cargar el kilometraje (RN2), con la dirección `#/vehicles/{vehículo}/mileage`, que hereda la página y el año de la pantalla del vehículo, como las demás ventanas (v5).
- **FR-004** _(RF4)_: Al agregar un service con más kilómetros que el kilometraje actual, o en un vehículo sin kilometraje cargado, el kilometraje actual debe pasar a ser el del service, con su fecha. Al editar un service, debe pasar solo si la edición cambia sus kilómetros y los nuevos cumplen esa misma condición (RN3).
- **FR-005** _(RF5)_: La tarjeta de cada vehículo en "Mis vehículos" debe mostrar el kilometraje actual, si lo tiene (RN5).
- **FR-006** _(RF6)_: La portada de la libreta debe mostrar el kilometraje actual con su fecha, si el vehículo lo tiene (RN6).
- **FR-007**: Al guardar el kilometraje a mano, el sistema debe guardar el número escrito con la fecha de hoy y mostrar el aviso "Kilometraje actualizado.", según RN10 de v4 (RN2).
- **FR-008**: Al publicar v9, cada vehículo con services debe arrancar con el kilometraje del service de más kilómetros y la fecha de ese service; si hay varios con esos kilómetros, la más reciente. Los vehículos sin services deben arrancar sin kilometraje cargado (CA12, CL10).
- **FR-009**: Si se pierde la conexión al guardar el kilometraje, el sistema debe mostrar "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", no debe mostrarlo como guardado y no debe borrar el número escrito, como en FR-018 de v2 (CL7).

**Dispositivos y accesibilidad**

- **FR-010**: Todo lo de esta spec debe cumplir FR-019 de v4:
  - se usa completo desde un celular de 320 px;
  - está en español de Argentina con voseo, con exactamente los textos de esta spec;
  - cumple WCAG 2.2 nivel AA, también con teclado, TalkBack, VoiceOver, el modo de alto contraste de Windows y la letra agrandada al 200 %.

### Key Entities

- **Vehículo**: suma dos datos.
  - **Kilometraje actual**: un número entero entre 0 y 2.000.000, o "sin cargar". Una vez cargado, se cambia pero no se borra.
  - **Fecha del kilometraje actual**: un día, sin hora. Es el día en que se guardó a mano o la fecha del service que lo hizo subir. Está cargada si y solo si el kilometraje lo está.

  Los dos pertenecen al vehículo: se mantienen al corregir la patente (CL8) y se borran con el vehículo y con la cuenta. No se guarda el historial de valores anteriores. Están en las copias diarias como el resto de los datos de la cuenta (v2).
- **Service**: no cambia. Sus kilómetros y su fecha pueden subir el kilometraje actual de su vehículo (RN3), pero se siguen aceptando con cualquier kilometraje válido, sin compararlo con el actual (CL4 de v1).

### Reglas de negocio

#### RN1. Qué es el kilometraje actual

- Es un solo valor por vehículo: lo último que se cargó. No se guarda el historial de valores anteriores.
- Su fecha es el día en que se guardó a mano, o la fecha del service que lo hizo subir (RN3).
- Una vez cargado, se puede cambiar pero no borrar.
- Agregar un vehículo no pide kilometraje: el vehículo nuevo arranca sin kilometraje cargado.

#### RN2. Actualizarlo a mano

- La ventana "Actualizar kilometraje" tiene, en este orden:
  - el título "Actualizar kilometraje" y la X de RN3 de v7;
  - el campo "Kilometraje actual", con "km" fijo adentro, a la derecha, como el campo "Kilometraje" de un service, y la pista "Lo que marca hoy el tablero.";
  - los botones "Cancelar" y "Guardar" (principal), con el texto de espera "Guardando…".
- El campo viene completo con el kilometraje actual, con punto de miles, por ejemplo "52.300". Sin kilometraje cargado, viene vacío.
- Sigue las reglas de RN3 de v1: número entero entre 0 y 2.000.000, con o sin puntos de miles, y los mismos mensajes de error: "Ingresá el kilometraje.", "El kilometraje tiene que ser un número entero, sin decimales." y "El kilometraje no puede superar los 2.000.000 km.". Abre el mismo teclado que el campo "Kilometraje" de un service.
- Al guardar, la fecha pasa a ser la de hoy, la ventana se cierra, el foco vuelve a "Actualizar kilometraje" y aparece el aviso "Kilometraje actualizado.".
- Si se guarda el mismo número, se guarda igual y solo se actualiza la fecha. Sirve para confirmar que el dato sigue siendo cierto.
- Se acepta un número menor que el anterior o que el de un service, como en CL4 de v1, porque el cuentakilómetros pudo haberse cambiado. No se muestra ningún aviso por eso (CL1).
- Se comporta como las demás ventanas (FR-005 de v4, FR-005 de v7):
  - se abre centrada en la tablet y en la computadora, y a pantalla completa en el celular;
  - al abrirse, el foco va al campo;
  - se cierra sin guardar y sin pedir confirmación con "Cancelar", la X, Escape o Atrás, y tocar el fondo oscurecido no la cierra;
  - mientras se guarda, la X, "Cancelar" y Escape no hacen nada, y "Cancelar" queda deshabilitado hasta que termina (CL2 de v7).
- Ejemplo: el 08/12/2026, el dueño cambia 50.000 por 52.300. La tarjeta de la pantalla del vehículo muestra "52.300 km" y "Actualizado el 08/12/2026".

#### RN3. Subida automática por un service

- **Al agregar un service**: si sus kilómetros son mayores que el kilometraje actual, o si el vehículo no tiene kilometraje cargado, el kilometraje actual pasa a ser el del service, con la fecha del service.
- **Al editar un service**: pasa lo mismo, pero solo si la edición cambia los kilómetros del service. Editar la fecha, "Qué se hizo" o el costo no toca el kilometraje actual (aclaración del 2026-12-08, CL9).
- Si el service tiene igual o menos kilómetros que el actual, el kilometraje actual no cambia, ni su fecha (CL12).
- Eliminar un service o bajarle los kilómetros nunca baja el kilometraje actual (CL4).
- La fecha del service puede ser anterior a la del kilometraje actual: si sus kilómetros son mayores, gana el número mayor y la fecha pasa a ser la del service (CL2).
- La subida no muestra un aviso propio: después de guardar el service se ve el aviso de siempre, "Service guardado." o "Service actualizado.", y la tarjeta ya con el valor nuevo (aclaración del 2026-12-09).
- El service se sigue aceptando con cualquier kilometraje válido, sin compararlo con el actual (CL4 de v1).
- Ejemplos:
  - Con 52.300 km actuales, se carga un service del 10/12/2026 a 55.000 km. El kilometraje actual pasa a 55.000 km, actualizado el 10/12/2026.
  - Con 52.300 km actuales, se carga un service viejo del 15/03/2026 a 45.000 km. El kilometraje actual sigue en 52.300 km.
  - Con 40.000 km cargados a mano, se edita el texto de un service viejo de 55.000 km. El kilometraje actual sigue en 40.000 km.

#### RN4. Tarjeta en la pantalla del vehículo

- Va debajo de la patente, la cantidad de services y el último service, y arriba de "Agregar service" y "Descargar libreta". Sin services, va arriba del estado "Sin services".
- Es una tarjeta como las de RN7 de v4 y las de "Mi perfil": fondo blanco, borde de 1 px #DCDDE1, esquinas de 12 px y sin sombra, con el relleno de las tarjetas de "Mi perfil" (aclaración del 2026-12-08). Ocupa el mismo ancho que las tarjetas de los services.
- Muestra, de arriba hacia abajo:
  - la etiqueta "Kilometraje actual", en texto secundario #5C6370 de 14 px;
  - el valor, por ejemplo "52.300 km", en Inter de 18 px semibold con dígitos de ancho fijo, en tinta #111418, en todos los anchos (aclaración del 2026-12-09);
  - "Actualizado el 08/12/2026", en texto secundario #5C6370 de 14 px, con dígitos de ancho fijo;
  - el botón de texto "Actualizar kilometraje", con el ícono `pencil` a la izquierda, en azul patente #0B3A8E.
- Sin kilometraje cargado, en lugar del valor y la fecha muestra "Sin cargar", en texto secundario #5C6370 de 14 px, como la etiqueta (aclaración del 2026-12-09), y el botón es el mismo.
- El lector de pantalla lee la etiqueta, el valor y la fecha en ese orden, y después el botón.
- El botón se subraya siempre, como "Limpiar filtros", y solo debajo del texto: no está en el encabezado, ni es "Mis vehículos", ni va en una fila de acciones junto a otro botón (criterio de subrayado de v5, RN4 de v7 y aclaración del 2026-12-09).

#### RN5. Tarjeta en "Mis vehículos"

- Debajo de la chapa, muestra el valor, por ejemplo "52.300 km", en Inter semibold con dígitos de ancho fijo, en tinta #111418. Mide 16 px en el celular y la tablet, y 18 px en la computadora, igual que la fecha y el costo de la tarjeta de service (aclaración del 2026-12-09). No muestra la fecha.
- Sin kilometraje cargado, no muestra esa línea.
- Las líneas de cantidad de services y de último service siguen como en v4, debajo del kilometraje.
- El lector de pantalla anuncia "Kilometraje actual: 52.300 km", con el nombre del dato, como los datos de la tarjeta de service, que se anuncian con su nombre.
- No lleva ícono (RN2 de v7).

#### RN6. Portada de la libreta

- Debajo de la patente, muestra "Kilometraje actual: 52.300 km, al 08/12/2026", centrada y con la misma letra que "Descargada el 08/12/2026", que queda debajo.
- Sin kilometraje cargado, no muestra esa línea, y la portada es igual a la de v8. Usando la app, esto no pasa desde v9: todo vehículo con services tiene kilometraje (RN3, FR-008), y sin services no hay libreta. La regla queda por si un vehículo llegara sin kilometraje, y no es un criterio de aceptación.
- Usa el kilometraje guardado en la cuenta al descargarla, aunque la pantalla no se haya actualizado (RN7 de v2).
- No cambian las hojas de los services, la cantidad de hojas, el tamaño, el nombre del archivo ni los metadatos.

#### RN7. Cambios desde dos dispositivos a la vez

- Si se actualiza a mano desde dos dispositivos al mismo tiempo, queda el último que se guardó, como en RN7 de v2 (CL6).
- Si se actualiza a mano en un dispositivo y se carga o edita un service en otro al mismo tiempo, cada cambio se aplica sobre lo que hay guardado en ese momento, con las reglas de RN2 y RN3 (CL13).
- Si se elimina el vehículo mientras la ventana está abierta en otro dispositivo, al guardar se ve "Este vehículo fue eliminado desde otro dispositivo." y se vuelve a "Mis vehículos", como en RN5 de v3. No se guarda nada.
- Los cambios de otro dispositivo se ven al actualizar la pantalla, como en v2 (CA16).

#### RN8. Rendimiento

- Guardar el kilometraje tarda menos de 1 segundo, también con los 1.000 dueños simultáneos de RN8 de v2.
- Guardar, editar y eliminar un service siguen tardando menos de 1 segundo (RN8 de v2 y de v5), también cuando el service sube el kilometraje.
- Mostrar el kilometraje no cambia los tiempos de "Mis vehículos" (RN4 de v3) ni de la pantalla del vehículo (RN8 de v5), y la libreta se sigue descargando en menos de 3 segundos (RN8 de v2).
- Cómo se mide, igual que en RN8 de v2: la prueba de 1.000 dueños (CA17) suma, en cada vuelta, actualizar el kilometraje de un vehículo. El 95 % de las veces, cada acción tiene que cumplir su tiempo, y ninguna puede terminar en error.

### Textos de la interfaz

Siguen vigentes todos los textos de v1 a v8, salvo los que esta tabla agrega.

| Situación | Texto |
| --- | --- |
| Tarjeta de la pantalla del vehículo: etiqueta | Kilometraje actual |
| Tarjeta de la pantalla del vehículo: valor | [kilometraje]. Por ejemplo: 52.300 km |
| Tarjeta de la pantalla del vehículo: fecha | Actualizado el [fecha]. Por ejemplo: Actualizado el 08/12/2026 |
| Tarjeta de la pantalla del vehículo, sin kilometraje | Sin cargar |
| Botón de la tarjeta | Actualizar kilometraje |
| Título de la ventana | Actualizar kilometraje |
| Campo de la ventana | Etiqueta: Kilometraje actual — Dentro del campo: km — Pista: Lo que marca hoy el tablero. |
| Botones de la ventana | Cancelar — Guardar — Mientras guarda: Guardando… |
| Errores del campo | Los de RN3 de v1: Ingresá el kilometraje. — El kilometraje tiene que ser un número entero, sin decimales. — El kilometraje no puede superar los 2.000.000 km. |
| Aviso al guardar | Kilometraje actualizado. |
| Tarjeta de "Mis vehículos" | [kilometraje]. Por ejemplo: 52.300 km. El lector de pantalla anuncia: Kilometraje actual: 52.300 km |
| Portada de la libreta | Kilometraje actual: [kilometraje], al [fecha]. Por ejemplo: Kilometraje actual: 52.300 km, al 08/12/2026 |

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Desde la pantalla del vehículo, el dueño actualiza el kilometraje con dos toques, "Actualizar kilometraje" y "Guardar", más el número. Ve el valor nuevo y el aviso en menos de 1 segundo después de tocar "Guardar". _(CA2, RN8)_
- **SC-002**: En los casos de CA8 a CA11 y de CL2 a CL4, CL9, CL12 y CL17, el kilometraje actual y su fecha son exactamente los que dicen RN3 y la aclaración del 2026-12-08, sin cargarlos a mano.
- **SC-003**: Al publicar v9, todos los vehículos con services muestran el kilometraje del service de más kilómetros con la fecha de ese service, la más reciente si hay varios (CL10), y ninguno sin services muestra un kilometraje. _(CA12, FR-008)_
- **SC-004**: Con 20 vehículos con kilometraje y 100 services cada uno, "Mis vehículos" aparece en menos de 1 segundo, y cada tarjeta con kilometraje lo muestra debajo de la chapa. _(CA13, CA18)_
- **SC-005**: La portada de la libreta dice "Kilometraje actual: 52.300 km, al 08/12/2026" cuando el vehículo tiene ese kilometraje, y toda libreta de un vehículo con services lleva esa línea. Fuera de ella, la libreta es igual a la de v8 y se descarga en menos de 3 segundos. _(CA14, CA15, RN6)_
- **SC-006**: La prueba de 1.000 dueños simultáneos, con la acción nueva, informa que el 95 % de las veces cada acción cumplió su tiempo, que ninguna terminó en error y que ningún dueño recibió datos de otro. _(CA17, RN8)_
- **SC-007**: Con TalkBack o VoiceOver, la tarjeta del kilometraje y la de "Mis vehículos" se anuncian con el nombre del dato, y la ventana se usa completa con el teclado. Con la letra al 200 % en un celular de 320 px, nada se desplaza de costado. _(FR-010, CL11)_
- **SC-008**: Los criterios CA1–CA18 de esta spec y los de v1 a v8 que siguen vigentes se cumplen al usar la aplicación como lo haría el dueño, desde un celular y desde una computadora.

## Assumptions

- Siguen valiendo los supuestos de v1 a v8:
  - los navegadores;
  - el celular de referencia, con datos móviles 4G;
  - la conexión a internet, necesaria para usar Guantera;
  - quien recibe la libreta;
  - el servicio de envío de emails;
  - el sistema visual de v4, con los cambios de v5 a v8.
- **Fechas de los ejemplos**: son de diciembre de 2026, como las de la descripción. Si se verifica antes de una de esas fechas, el service se carga con una fecha que no sea posterior a hoy (RN2 de v1), y el resultado es el mismo.
- **"Hoy"** es la fecha del dispositivo al guardar, como la fecha con la que arranca un service nuevo (v4) y "Descargada el" de la libreta (v1).
- **Datos** (principio 5 de la constitución): el kilometraje actual es un dato del vehículo, no de la persona. Nada lo pide: agregar un vehículo no lo pide, y el dueño lo carga solo si quiere. Solo lo ve el dueño de la cuenta y quien recibe su libreta.
- **Registro de actividad**: no suma eventos, como no los tienen los vehículos ni los services (v2).
- **Nombre del dato en "Mis vehículos"**: el valor se ve sin etiqueta, como pide la descripción, y el lector de pantalla lo anuncia con su nombre, como los datos de la tarjeta de service (RN5).
- **Pendientes de v8**: pasan a esta versión, y las tareas de esta versión los incluyen. Las verificaciones se hacen sobre v9. Son T046–T050 y T052–T112 de [tasks.md de v8](../008-mantenimiento-tecnico/tasks.md), salvo T065, T069, T078, T093 y T101, que ya están hechas, con lo que les falta según su lista "Pasa a la próxima spec":
  - el celular real (Android e iPhone) y la tablet táctil, con Atrás y el gesto de Atrás;
  - abrir los enlaces de los emails en el celular;
  - la letra "Grande" real de los navegadores, el zoom de 50 % a 200 % y el celular de 320 px con su letra al 200 %;
  - el globo con la letra "Grande" real;
  - el pre-commit, al hacer el primer commit;
  - TalkBack y VoiceOver;
  - el modo de alto contraste de Windows;
  - el modo oscuro en el celular, también con el tema oscuro para sitios del navegador;
  - la opción de reducir el movimiento del propio sistema;
  - los tiempos en el celular de referencia;
  - dos dispositivos reales;
  - los 48 px con pantalla táctil y la letra grande del celular;
  - Firefox, Safari y Edge, también los cortes en rem en Safari;
  - los gestores de contraseñas y el teclado del celular;
  - las libretas en otro celular;
  - producción real: HTTPS, la cookie, el proxy, las copias, el monitoreo y el servicio de emails real en Gmail y en Outlook;
  - la revisión de FR-011 de v2;
  - T069 de v3 (la herramienta que detecta pedidos repetidos todavía no ve las rutas de la API);
  - la flecha del filtro por año con la lista abierta (T112).

### Fuera de alcance

- Historial de kilometrajes anteriores, gráficos o promedios de kilómetros por día.
- Calcular cuántos kilómetros se hicieron desde el último service.
- Recordatorios o avisos por kilometraje, como el próximo service a cierta cantidad de kilómetros.
- Actualizar el kilometraje desde "Mis vehículos" o al agregar un vehículo.
- Borrar el kilometraje actual o elegir a mano su fecha.
- Avisar cuando el número cargado es menor que el anterior.
- Millas u otras unidades.
- Mostrar la fecha del kilometraje en "Mis vehículos".
- Completar el campo "Kilometraje" de un service nuevo con el kilometraje actual.
- Que la fecha del kilometraje siga a la del service que lo hizo subir cuando a ese service se le cambia solo la fecha (aclaración del 2026-12-08, CL9).
- Todo lo que ya estaba fuera de alcance en v1 a v8. Son:
  - **Cuenta y acceso**:
    - pagos y planes;
    - usar Guantera sin conexión o sin cuenta;
    - iniciar sesión con Google, Facebook u otros servicios;
    - verificación en dos pasos;
    - ver o cerrar una por una las sesiones de otros dispositivos;
    - pedir nombre, apellido, teléfono u otros datos personales;
    - pasar a la cuenta los datos de v1;
    - transferir el historial de una patente a otra cuenta;
    - ver los cambios de otro dispositivo sin actualizar la pantalla;
    - una página de privacidad o de términos;
    - avisos por email de inicios de sesión o de cambios de contraseña;
    - avisar al email anterior cuando se cambia el email;
    - guardar en la cuenta el email con el que se creó o los emails anteriores;
    - cancelar un cambio de email pendiente;
    - preferencias: idioma, tema o notificaciones;
    - otras opciones en el menú de la cuenta además de "Mi perfil" y "Cerrar sesión".
  - **Vehículos**:
    - más de 20 vehículos por cuenta;
    - ponerle un nombre o apodo a un vehículo;
    - ordenar, buscar o filtrar vehículos;
    - un selector para pasar de un vehículo a otro sin volver a "Mis vehículos";
    - recordar el último vehículo que se vio;
    - compartir un vehículo con otra cuenta;
    - otros datos del vehículo además de la patente y el kilometraje actual, como tipo, marca, modelo, año o color;
    - verificar la patente en un registro oficial.
  - **Services**:
    - mover un service de un vehículo a otro;
    - importar datos;
    - otros datos del service;
    - recordatorios;
    - totales, estadísticas o comparaciones;
    - buscar en otros datos del service además de "Qué se hizo";
    - filtrar por rango de fechas, kilometraje o costo;
    - ordenar los services de otra forma;
    - recordar la búsqueda o el filtro (salvo el año, que va en la dirección de la pantalla del vehículo).
  - **Listas**:
    - números de página para saltar a una página puntual, o botones de primera y última página;
    - elegir cuántos vehículos o services se ven por página;
    - desplazamiento infinito o botón "Cargar más";
    - recordar la página al volver a entrar a una pantalla (salvo con Atrás, al actualizar o con un enlace copiado);
    - paginar otras listas o la libreta.
  - **Libreta**:
    - una libreta con varios vehículos;
    - una libreta solo con los services filtrados;
    - otros cambios al contenido de la libreta además de la línea del kilometraje actual;
    - compartir la libreta desde la app;
    - la accesibilidad de la libreta PDF.
  - **Diseño e idioma**:
    - modo oscuro, elegir colores o temas;
    - cambiar la foto de perfil, subir una propia o mostrar iniciales;
    - logo, ilustraciones o fotos;
    - elementos 3D, parallax, sonidos o animaciones decorativas;
    - emojis, íconos de otra familia o íconos junto a datos y en títulos;
    - otros idiomas o monedas.
  - **Direcciones**:
    - mostrar "No encontramos lo que buscás." en cualquier dirección desconocida;
    - cortes de pantalla que no crezcan con la letra del navegador;
    - sacar las direcciones viejas en español.
