# Feature Specification: Guantera v3 — Varios vehículos en la misma cuenta

**Feature Branch**: `003-varios-vehiculos`

**Created**: 2026-11-29

**Status**: Approved

**Input**: User description: "Especificación: Guantera v3. Una cuenta puede tener varios vehículos y pasar de uno a otro. Cada vehículo sigue teniendo sus propios services y su propia libreta. Incluye objetivo, usuarios, HU1–HU5, RF1–RF7, RN1–RN5, CA1–CA17, CL1–CL8, los cambios sobre v1 y v2 y lo que queda fuera de alcance."

**Base**: esta spec cambia [Guantera v1](../001-libreta-services/spec.md) y [Guantera v2](../002-cuentas-sincronizacion/spec.md). Todo lo de v1 y v2 sigue vigente salvo lo que indica la sección [Cambios sobre v1 y v2](#cambios-sobre-v1-y-v2). Para no confundir las tres numeraciones, las referencias a las otras specs dicen siempre "de v1" o "de v2" (por ejemplo, "RN9 de v2"). Sin esa aclaración, el número es de esta spec. La "pantalla principal" de v1 y v2 es, desde v3, la pantalla de cada vehículo.

## Clarifications

### Session 2026-11-29

- Q: Después de agregar un vehículo, ¿adónde se va? → A: A la pantalla del vehículo nuevo, con "Todavía no cargaste ningún service.", como en v2 después de registrar la patente. El primer service se carga con un toque menos. Queda en FR-002.
- Q: En v2, "Entraste como [email]", Cerrar sesión y Eliminar cuenta están en la pantalla de la patente y en la principal. ¿Dónde van en v3? → A: Solo en "Mis vehículos". La pantalla del vehículo queda con lo del vehículo, y Eliminar vehículo y Eliminar cuenta no quedan juntos. Queda en FR-009.
- Q: En la prueba de 1.000 dueños (CA17), ¿cuántos vehículos tienen las cuentas? → A: La mitad, 1 vehículo con 1 service. La otra mitad, 20 vehículos con 100 services cada uno, que es el peor caso de RN4. Así se siguen cubriendo los casos de v2: listas de 1 y de 100 services y libreta de 100. Queda en Assumptions.
- Q: ¿Qué textos llevan las pantallas nuevas y los que cambian? → A: Los de "Textos de la interfaz": la pantalla Mis vehículos, la pantalla Agregar vehículo, el botón Volver a Mis vehículos (también en "No encontramos lo que buscás.", en lugar de Ir al inicio) y el texto nuevo de Eliminar cuenta.
- Q: ¿Se aceptan los supuestos propuestos? Son la pantalla al entrar, la cuenta sin vehículos, cuándo aparece el límite de 20, cómo se pasa de un vehículo a otro, que la lista solo abre vehículos, corregir la patente, volver a agregar un vehículo eliminado, el vehículo eliminado desde otro dispositivo, dos patentes agregadas a la vez, cuándo se actualizan las cantidades, las esperas y los errores de conexión, las cuentas de v2, las copias, el registro de actividad, cómo se miden los tiempos, la libreta, la accesibilidad y las verificaciones pendientes de 002. → A: Sí, todos. Quedan en las reglas de negocio, los casos límite y la sección Assumptions.
- Q: (durante `/speckit-clarify`) ¿La prueba de 1.000 dueños tiene que incluir agregar y eliminar un vehículo? → A: Sí, solo en las cuentas con 1 vehículo: en cada vuelta agregan un vehículo nuevo y lo eliminan al final, así cada cuenta termina la vuelta igual que la empezó. Las cuentas con 20 vehículos no agregan, porque ya están en el máximo. Queda en RN4, SC-004 y Assumptions.
- Q: (durante `/speckit-clarify`) En "Mis vehículos", ¿"Entraste como [email]", Cerrar sesión y Eliminar cuenta van arriba o abajo de la lista? → A: Arriba, como en la pantalla principal de v2: el título, "Entraste como [email]" con Cerrar sesión y Eliminar cuenta, y después Agregar vehículo y la lista. Se ve enseguida con qué cuenta se entró, y Cerrar sesión está a mano aunque haya 20 vehículos. Queda en FR-009, RN3 y "Textos de la interfaz".
- Q: (durante `/speckit-clarify`) ¿Con cuántos vehículos en la cuenta se mide que el dueño carga un service en menos de 1 minuto? → A: Con 20 vehículos, cargando el service en el último de la lista. Es el peor caso, el mismo de RN4: si se cumple ahí, se cumple con menos. Queda en SC-001.

## User Scenarios & Testing _(mandatory)_

### Contexto y usuarios

En Guantera v2 cada cuenta tiene un solo vehículo. Quien tiene un auto y una moto, o el auto propio y la camioneta del trabajo, necesita una cuenta con un email distinto para cada uno. Guantera v3 permite tener varios vehículos en la misma cuenta y pasar de uno a otro. Cada vehículo sigue teniendo sus propios services y su propia libreta.

- **Dueño de vehículos**: el mismo de v2, pero puede tener más de un vehículo: autos, motos, camionetas u otros vehículos patentados en Argentina. Distingue sus vehículos por la patente.
- **Quien recibe la libreta**: el mismo de v1. No usa Guantera: solo abre el PDF de un vehículo.

Usos reales:

- Tiene un auto y una moto. Sale del taller con la moto, entra a Guantera, elige la moto y carga el service.
- Vende el auto. Descarga la libreta del auto para el comprador, y los services de la moto no aparecen.
- A la noche carga desde la computadora los tickets de los dos vehículos, pasando de uno a otro.

### User Story 1 - Agregar vehículos a la cuenta (Priority: P1)

(HU1) El dueño agrega todas sus patentes a la misma cuenta, para no tener una cuenta por vehículo.

**Why this priority**: Es lo que v3 agrega. Sin poder agregar vehículos no hay nada que elegir ni entre qué pasar.

**Independent Test**: Con una cuenta nueva, agregar patentes válidas, inválidas, repetidas y hasta pasar el máximo, y revisar qué queda en "Mis vehículos".

**Acceptance Scenarios**:

1. **Dado** una cuenta recién creada, **cuando** el dueño toca el enlace de confirmación, **entonces** entra a "Mis vehículos" y ve "Todavía no agregaste ningún vehículo.", el botón Agregar vehículo y "Entraste como ana@mail.com". _(CA2, reemplaza CA2 de v2)_
2. **Dado** "Mis vehículos", **cuando** se toca Agregar vehículo, **entonces** se ve la pantalla Agregar vehículo, con el campo Patente y los botones Guardar y Cancelar.
3. **Dado** la pantalla Agregar vehículo, **cuando** se ingresa "ab-123-cd" y se toca Guardar, **entonces** se abre la pantalla del vehículo AB 123 CD con "Todavía no cargaste ningún service." _(FR-002)_
4. **Dado** que se agregó AB 123 CD, **cuando** se vuelve a "Mis vehículos", se agrega A 123 BCD y se vuelve otra vez a "Mis vehículos", **entonces** la lista muestra AB 123 CD primero y A 123 BCD después. _(CA3)_
5. **Dado** la pantalla Agregar vehículo, **cuando** se ingresa "AB 12 CD" o se deja la patente vacía y se toca Guardar, **entonces** aparece "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC." y no se agrega nada. _(RN1 de v1)_
6. **Dado** una cuenta con AB 123 CD, **cuando** se agrega "ab-123-cd" o "ab123cd", **entonces** aparece "Ya tenés un vehículo con esa patente." y no se agrega. _(CA9, CL1, RN2)_
7. **Dado** una cuenta con 19 vehículos, **cuando** se agrega otro, **entonces** se agrega y la cuenta queda con 20. _(RN1)_
8. **Dado** una cuenta con 20 vehículos, **cuando** se toca Agregar vehículo, **entonces** aparece "Llegaste al máximo de 20 vehículos.", no se abre la pantalla Agregar vehículo y la lista sigue con 20. _(CA11, CL3, RN1)_
9. **Dado** la pantalla Agregar vehículo con una patente escrita, **cuando** se toca Cancelar, **entonces** se vuelve a "Mis vehículos", no se agrega nada y no se pide confirmación.
10. **Dado** la pantalla Agregar vehículo con una patente válida, **cuando** se toca Guardar dos veces seguidas, **entonces** el botón dice "Guardando…", no se puede volver a tocar y se agrega un solo vehículo. _(FR-025 de v2)_
11. **Dado** que Ana tiene AB 123 CD con 5 services, **cuando** Juan agrega AB 123 CD en su cuenta, **entonces** se agrega, Juan lo ve sin services y Ana sigue viendo sus 5. _(RN2, RN6 de v2)_

---

### User Story 2 - Ver mis vehículos y elegir uno (Priority: P1)

(HU2) Al entrar, el dueño ve la lista de sus vehículos, cada uno con su cantidad de services, y elige en cuál cargar un service.

**Why this priority**: Es la puerta de entrada de v3: todo empieza en "Mis vehículos". Junto con la User Story 1 forma el producto mínimo.

**Independent Test**: Con una cuenta con varios vehículos y distinta cantidad de services, iniciar sesión, revisar la lista, abrir cada vehículo, actualizar la pantalla y abrir direcciones de vehículos eliminados o de otra cuenta.

**Acceptance Scenarios**:

1. **Dado** una cuenta confirmada con vehículos, **cuando** se inicia sesión, **entonces** se ve "Mis vehículos". _(CA1, reemplaza CA1 de v1)_
2. **Dado** AB 123 CD con 5 services, A 123 BCD sin services y 123 ABC con 1, **cuando** se mira "Mis vehículos", **entonces** se ven "AB 123 CD · 5 services", "A 123 BCD · Sin services" y "123 ABC · 1 service", en el orden en que se agregaron. _(CA4, RN3)_
3. **Dado** "Mis vehículos", **cuando** se toca AB 123 CD, **entonces** se ve su pantalla, con AB 123 CD como título y solo sus services, en el orden de RN6 de v1. Al tocar A 123 BCD se ven solo los suyos. _(CA5, FR-004)_
4. **Dado** la pantalla de A 123 BCD, **cuando** se actualiza la pantalla, **entonces** se sigue viendo A 123 BCD. _(CA8, RF6)_
5. **Dado** una sesión iniciada, **cuando** se cierra el navegador y se vuelve a abrir Guantera desde su ícono, **entonces** se ve "Mis vehículos". _(FR-001)_
6. **Dado** que la sesión venció mientras estaba abierto A 123 BCD, **cuando** se inicia sesión otra vez, **entonces** se ve "Mis vehículos", no A 123 BCD. _(FR-001, CL20)_
7. **Dado** una sesión iniciada, **cuando** se abre la dirección de un vehículo eliminado o de otra cuenta, **entonces** se ve "No encontramos lo que buscás." con el botón Volver a Mis vehículos, y ningún dato. _(CL8, FR-006)_
8. **Dado** "Mis vehículos", **cuando** se mira la pantalla, **entonces** se ven "Entraste como ana@mail.com" y los botones Cerrar sesión y Eliminar cuenta. En la pantalla de un vehículo no están. _(FR-009)_
9. **Dado** una cuenta de v2 con AB 123 CD y 3 services, **cuando** se entra con v3, **entonces** "Mis vehículos" muestra "AB 123 CD · 3 services" y adentro están los 3. _(FR-011)_
10. **Dado** "Mis vehículos" sin conexión, **cuando** la lista no se puede cargar, **entonces** aparece "No se pudo cargar. Revisá tu conexión e intentá de nuevo." con el botón Reintentar. _(FR-015, CL17)_

---

### User Story 3 - Pasar de un vehículo a otro (Priority: P2)

(HU3) El dueño carga services de varios vehículos en un rato, pasando de uno a otro.

**Why this priority**: Es el uso de la noche con los tickets de los dos vehículos. Las User Stories 1 y 2 ya permiten elegir cualquier vehículo. Esta historia asegura que el cambio sea corto y que los services no se mezclen.

**Independent Test**: Con dos vehículos, cargar services en uno, volver, cargar en el otro y revisar las dos listas y las cantidades de "Mis vehículos".

**Acceptance Scenarios**:

1. **Dado** la pantalla de AB 123 CD, **cuando** se toca Volver a Mis vehículos, **entonces** se ve "Mis vehículos". _(CA7, RF5)_
2. **Dado** la pantalla de AB 123 CD, **cuando** se vuelve a "Mis vehículos" y se toca A 123 BCD, **entonces** se ve la pantalla de A 123 BCD: se pasó de un vehículo a otro con dos toques. _(SC-002)_
3. **Dado** AB 123 CD con 5 services, **cuando** se elige A 123 BCD y se le carga un service, **entonces** el service aparece en A 123 BCD y AB 123 CD sigue con sus 5. _(CA6)_
4. **Dado** AB 123 CD con 5 services, **cuando** se le carga un service y se vuelve a "Mis vehículos", **entonces** se ve "AB 123 CD · 6 services". _(FR-014)_
5. **Dado** el formulario de un service, **cuando** se mira la pantalla, **entonces** no tiene el botón Volver a Mis vehículos: Guardar y Cancelar vuelven a la pantalla del vehículo, como en v1. _(FR-005)_

---

### User Story 4 - Descargar la libreta de un vehículo (Priority: P2)

(HU4) El dueño descarga la libreta de un solo vehículo, para dársela a quien se lo vende.

**Why this priority**: Es el uso de la venta. La libreta de v1 ya existe. Esta historia asegura que tenga solo los services del vehículo elegido.

**Independent Test**: Con dos vehículos con services distintos, descargar la libreta desde cada uno y revisar el nombre del archivo, la portada y las hojas.

**Acceptance Scenarios**:

1. **Dado** AB 123 CD con 3 services y A 123 BCD con 2, **cuando** se descarga la libreta desde la pantalla de AB 123 CD, **entonces** el archivo se llama guantera-AB123CD.pdf, la portada muestra AB 123 CD y "3 services registrados", tiene 4 hojas y ninguna es de un service de A 123 BCD. _(CA12, RF7)_
2. **Dado** ese mismo caso, **cuando** se descarga la libreta desde la pantalla de A 123 BCD, **entonces** el archivo se llama guantera-A123BCD.pdf, la portada dice "2 services registrados" y tiene 3 hojas.
3. **Dado** A 123 BCD sin services y AB 123 CD con services, **cuando** se toca Descargar libreta en la pantalla de A 123 BCD, **entonces** aparece "Todavía no cargaste ningún service." y no se descarga nada. _(FR-012 de v1)_

---

### User Story 5 - Corregir la patente, eliminar un vehículo o la cuenta (Priority: P3)

(HU5, RF3 y RF4 de v1, RN9 de v2) El dueño corrige una patente mal escrita, elimina un vehículo que vendió sin perder los otros o elimina la cuenta con todos sus vehículos.

**Why this priority**: Corregir y eliminar ya existen desde v1. Esta historia ajusta las reglas para varios vehículos. Se usa poco.

**Independent Test**: Con dos o más vehículos con services, corregir patentes a valores repetidos y válidos, eliminar un vehículo y revisar los otros, y eliminar la cuenta.

**Acceptance Scenarios**:

1. **Dado** una cuenta con AB 123 CD y A 123 BCD, **cuando** se corrige A 123 BCD a "AB 123 CD", **entonces** aparece "Ya tenés un vehículo con esa patente." y queda A 123 BCD. _(CA10, CL2, RN2)_
2. **Dado** A 123 BCD, **cuando** se corrige a "a-123-bcd", **entonces** se guarda sin ningún mensaje y sigue A 123 BCD. _(RN2, CL9)_
3. **Dado** AB 123 CD con 5 services, el primero de la lista, **cuando** se corrige a "AC 456 DE", **entonces** sigue primero en "Mis vehículos" como "AC 456 DE · 5 services" y, al actualizar su pantalla, se sigue viendo AC 456 DE con sus 5 services. _(FR-007, CA17 de v1)_
4. **Dado** la pantalla de A 123 BCD, **cuando** se toca Eliminar vehículo, **entonces** aparece "¿Eliminar el vehículo A 123 BCD y todos sus services? No se puede deshacer. Si querés una copia, descargá la libreta antes." con los botones Eliminar y Cancelar. Con Cancelar no cambia nada. _(CA13)_
5. **Dado** esa confirmación, **cuando** se toca Eliminar, **entonces** se vuelve a "Mis vehículos", A 123 BCD ya no aparece y AB 123 CD conserva todos sus services. _(CA13, reemplaza CA18 de v1)_
6. **Dado** una cuenta con un solo vehículo, **cuando** se elimina, **entonces** "Mis vehículos" muestra "Todavía no agregaste ningún vehículo." y el botón Agregar vehículo. _(CL7)_
7. **Dado** que se eliminó A 123 BCD, **cuando** se agrega otra vez A 123 BCD, **entonces** aparece al final de la lista como "A 123 BCD · Sin services". _(RN2, CL12)_
8. **Dado** una cuenta con 20 vehículos, **cuando** se elimina uno, **entonces** se puede agregar otro. _(RN1)_
9. **Dado** "Mis vehículos", **cuando** se toca Eliminar cuenta, **entonces** se ve "¿Eliminar tu cuenta? Se borran tu email, tus vehículos y todos sus services. No se puede deshacer. Si querés una copia, descargá la libreta de cada vehículo antes.", el campo Contraseña y los botones Eliminar cuenta y Cancelar. _(FR-010, RN9 de v2)_
10. **Dado** una cuenta con 3 vehículos con services, **cuando** se elimina la cuenta con la contraseña correcta y después se crea y se confirma una cuenta nueva con el mismo email, **entonces** "Mis vehículos" muestra "Todavía no agregaste ningún vehículo." _(FR-010, RN9 de v2)_

---

### User Story 6 - Usar varios vehículos desde dos dispositivos a la vez (Priority: P2)

(RN5) El dueño tiene Guantera abierta en el celular y en la computadora y agrega, elimina o carga en distintos vehículos desde los dos. No queda ninguna patente repetida, ninguna cuenta pasa de 20 vehículos y ningún service termina en otro vehículo.

**Why this priority**: El dueño ya podía usar dos dispositivos a la vez desde v2. Con varios vehículos aparecen choques nuevos que no pueden dejar datos inconsistentes.

**Independent Test**: Con la misma cuenta en dos dispositivos, agregar la misma patente, agregar con 19 vehículos, cargar en vehículos distintos y eliminar un vehículo abierto en el otro, y revisar qué queda después de actualizar la pantalla.

**Acceptance Scenarios**:

1. **Dado** la misma cuenta en el celular y en la computadora, sin AB 123 CD, **cuando** se agrega AB 123 CD en los dos al mismo tiempo, **entonces** se agrega una sola vez: un dispositivo abre la pantalla del vehículo y el otro muestra "Ya tenés un vehículo con esa patente." Después de actualizar la pantalla, AB 123 CD aparece una sola vez en los dos. _(CA14, CL4)_
2. **Dado** una cuenta con 19 vehículos abierta en los dos, **cuando** se agrega una patente distinta en cada uno al mismo tiempo, **entonces** se agrega una sola y el otro dispositivo muestra "Llegaste al máximo de 20 vehículos." _(CL5)_
3. **Dado** una cuenta con 5 vehículos abierta en los dos, **cuando** se agrega una patente distinta en cada uno al mismo tiempo, **entonces** se agregan las dos, en el orden en que llegaron a la cuenta. _(RN5, CL15)_
4. **Dado** AB 123 CD abierto en el celular y A 123 BCD en la computadora, **cuando** se carga un service en cada uno al mismo tiempo, **entonces** se guardan los dos, cada uno en su vehículo. _(RN5)_
5. **Dado** A 123 BCD abierto en el celular, **cuando** se elimina desde la computadora y después el celular toca Guardar en un service, Corregir patente o Descargar libreta, **entonces** el celular muestra "Este vehículo fue eliminado desde otro dispositivo.", no guarda ni descarga nada y vuelve a "Mis vehículos", ya sin A 123 BCD. _(CA15, CL6)_
6. **Dado** ese mismo caso, **cuando** el celular toca Eliminar vehículo y confirma, **entonces** vuelve a "Mis vehículos" sin ningún mensaje de error. _(RN5, CL14)_
7. **Dado** ese mismo caso, **cuando** el celular actualiza la pantalla de A 123 BCD, **entonces** ve "No encontramos lo que buscás." con el botón Volver a Mis vehículos. _(RN5, CL13)_
8. **Dado** "Mis vehículos" abierto en la computadora, **cuando** se carga un service desde el celular, **entonces** la computadora no cambia sola: la cantidad nueva aparece al actualizar la pantalla o al volver a entrar a "Mis vehículos". _(FR-014, CL21)_

---

### Edge Cases

Los casos CL1 a CL8 son los de la descripción. Del CL9 en adelante salen de las aclaraciones y los supuestos aceptados.

- **CL1** — Se agrega una patente que ya está en la cuenta, escrita de otra forma: se muestra "Ya tenés un vehículo con esa patente." y no se agrega (RN2).
- **CL2** — Se corrige una patente a otra que ya está en la cuenta: no se guarda y queda la anterior (RN2).
- **CL3** — Se intenta agregar el vehículo número 21: se muestra "Llegaste al máximo de 20 vehículos." (RN1).
- **CL4** — Se agrega la misma patente desde dos dispositivos a la vez: se agrega una sola vez (RN5).
- **CL5** — Con 19 vehículos, se agrega uno desde cada dispositivo a la vez: se agrega uno solo (RN5).
- **CL6** — Se elimina un vehículo que está abierto en otro dispositivo: la próxima acción en ese dispositivo muestra "Este vehículo fue eliminado desde otro dispositivo." y vuelve a "Mis vehículos" (RN5).
- **CL7** — Se eliminan todos los vehículos: "Mis vehículos" muestra "Todavía no agregaste ningún vehículo." y el botón Agregar vehículo (RN3).
- **CL8** — Se abre la dirección de un vehículo eliminado o de otra cuenta: se muestra "No encontramos lo que buscás.", como en CL7 de v2, con el botón Volver a Mis vehículos y ningún dato.
- **CL9** — Se corrige una patente a la misma patente escrita de otra forma ("a-123-bcd" para A 123 BCD): no cuenta como repetida y se guarda sin ningún mensaje (RN2).
- **CL10** — La pantalla muestra 19 vehículos, pero el vehículo 20 ya se agregó desde otro dispositivo: Agregar vehículo abre la pantalla, y al tocar Guardar aparece "Llegaste al máximo de 20 vehículos." y no se agrega. Si además la patente está repetida, se muestra el mensaje del máximo (RN1).
- **CL11** — Un vehículo tiene 1.000 services o más: la cantidad se muestra con punto de miles, por ejemplo "AB 123 CD · 1.000 services" (RN3).
- **CL12** — Se elimina un vehículo y se vuelve a agregar la misma patente: es un vehículo nuevo, sin services, que va al final de la lista. La dirección del vehículo anterior muestra "No encontramos lo que buscás." (RN2).
- **CL13** — Se actualiza la pantalla de un vehículo que se eliminó desde otro dispositivo: se muestra "No encontramos lo que buscás.", porque actualizar es volver a abrir su dirección (RN5, CL8).
- **CL14** — Se elimina un vehículo que ya se había eliminado desde otro dispositivo: se vuelve a "Mis vehículos" sin ningún mensaje de error, como en CL23 de v2 (RN5).
- **CL15** — Se agregan dos patentes distintas desde dos dispositivos a la vez: se agregan las dos, en el orden en que llegaron a la cuenta, si con eso no se pasa de 20. Reemplaza CL22 de v2 (RN5).
- **CL16** — Se corrige la patente del mismo vehículo desde dos dispositivos: queda la última que se guardó. Si un dispositivo corrige un vehículo a AB 123 CD mientras el otro agrega AB 123 CD, se guarda uno solo y el otro muestra "Ya tenés un vehículo con esa patente." (RN5).
- **CL17** — "Mis vehículos" no carga por falta de conexión: aparece "No se pudo cargar. Revisá tu conexión e intentá de nuevo." con el botón Reintentar (FR-015).
- **CL18** — Se pierde la conexión al agregar un vehículo: aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", no se agrega y la patente escrita sigue en el campo (FR-015, FR-018 de v2).
- **CL19** — Se restaura una copia de seguridad después de una falla: un vehículo eliminado en las últimas 24 horas puede volver a aparecer, como un service en CL28 de v2. Una cuenta eliminada sigue sin volver nunca (RN11 de v2).
- **CL20** — La sesión se cierra o vence mientras se ve un vehículo, o se abre la dirección de un vehículo sin sesión: se pide iniciar sesión y después se va a "Mis vehículos", no a ese vehículo (FR-001).
- **CL21** — Se cargan o eliminan services desde otro dispositivo: las cantidades de "Mis vehículos" cambian al actualizar la pantalla o al volver a entrar a "Mis vehículos", no solas (FR-014).
- **CL22** — Guantera abierta en dos pestañas del mismo navegador, cada una con un vehículo distinto: cada pestaña sigue en el suyo al actualizar, y guardar en una no borra lo guardado en la otra (FR-017 de v1).

## Requirements _(mandatory)_

### Cambios sobre v1 y v2

Todo lo de [Guantera v1](../001-libreta-services/spec.md) y [Guantera v2](../002-cuentas-sincronizacion/spec.md) se mantiene igual, salvo lo de esta tabla. Lo que v1 y v2 dicen de "el vehículo" vale para cada vehículo de la cuenta.

| Antes                                                                                                                                                                                 | En v3                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-001 de v1 (RF1) y FR-015 de v2 (RF9): pedir la patente la primera vez y cada vez que la cuenta no tiene vehículo                                                                   | Reemplazados por FR-001 a FR-003 (RF1 a RF3): al entrar se ve "Mis vehículos". Sin vehículos, muestra "Todavía no agregaste ningún vehículo." y el botón Agregar vehículo. |
| FR-002 de v1 (RF2): un solo vehículo. Escenario 6 de la User Story 1 de v1: no hay forma de agregar otro                                                                              | Reemplazados por FR-002 y RN1: hasta 20 vehículos por cuenta.                                                                                                              |
| FR-003 de v1 (RF3): corregir la patente                                                                                                                                               | Sigue vigente, con RN2: no se puede corregir a la patente de otro vehículo de la cuenta (FR-007).                                                                          |
| FR-004 de v1 (RF4): eliminar el vehículo; al confirmar, se vuelve a pedir una patente                                                                                                 | Sigue vigente, pero al confirmar se vuelve a "Mis vehículos" y los demás vehículos no cambian (FR-008).                                                                    |
| CA1 y CA18 de v1, y CA2 de v2                                                                                                                                                         | Reemplazados por CA1, CA2 y CA13.                                                                                                                                          |
| RN10 de v2: al tocar el enlace de confirmación, se entra y se pide la patente                                                                                                         | Se entra a "Mis vehículos" (CA2).                                                                                                                                          |
| FR-007 de v2: después de entrar, a la pantalla de la patente o a la principal. Con la sesión iniciada, crear cuenta, iniciar sesión y recuperar la contraseña llevan a esas pantallas | Siempre a "Mis vehículos" (FR-001).                                                                                                                                        |
| FR-004, FR-006 y FR-012 de v2: Cerrar sesión, Eliminar cuenta y "Entraste como [email]" en la pantalla de la patente y en la principal                                                | Solo en "Mis vehículos" (FR-009).                                                                                                                                          |
| FR-016 de v2 (RN6) y CL7 de v2: "No encontramos lo que buscás." con el botón Ir al inicio                                                                                             | Sigue vigente, también para la dirección de un vehículo (CL8). El botón pasa a ser Volver a Mis vehículos.                                                                 |
| RN7 de v2: si el vehículo se eliminó desde otro dispositivo, cualquier cambio muestra el mensaje y se pide la patente                                                                 | Reemplazado por RN5: se muestra el mensaje y se vuelve a "Mis vehículos". El resto de RN7 de v2 sigue vigente dentro de cada vehículo.                                     |
| RN7 y CL22 de v2: la patente registrada desde dos dispositivos a la vez en una cuenta sin vehículo; queda la última                                                                   | Reemplazados por RN5: la misma patente se agrega una sola vez; dos patentes distintas, las dos.                                                                            |
| RN8 de v2 (rendimiento)                                                                                                                                                               | Se amplía con RN4.                                                                                                                                                         |
| SC-003 de v2: la lista de services se mide desde que se toca el ícono de Guantera                                                                                                     | Desde el ícono se mide "Mis vehículos". La lista de services se mide desde que se toca el vehículo en "Mis vehículos" (RN4, SC-003).                                       |
| Prueba de 1.000 dueños (Assumptions de v2): un vehículo por cuenta                                                                                                                    | Cambia el perfil (Assumptions).                                                                                                                                            |
| SC-001 de v2: crear la cuenta, confirmar el email y registrar la patente en menos de 3 minutos                                                                                        | Se lee "agregar el primer vehículo" en lugar de "registrar la patente".                                                                                                    |
| RN9 de v2: eliminar la cuenta borra "el vehículo y todos sus services"                                                                                                                | Borra todos los vehículos de la cuenta con sus services. Cambia el texto de la confirmación (FR-010).                                                                      |
| Pantalla de la patente de v1 y v2 ("Ingresá la patente de tu vehículo")                                                                                                               | La reemplaza la pantalla Agregar vehículo. Donde v2 nombra la pantalla de la patente, se lee "Mis vehículos" (sesión y cuenta) o "Agregar vehículo" (Guardando…).          |
| Key Entities de v2: la cuenta tiene cero o un vehículo                                                                                                                                | Tiene de 0 a 20 vehículos.                                                                                                                                                 |
| Fuera de alcance de v1 y v2: más de un vehículo                                                                                                                                       | Entra en v3.                                                                                                                                                               |
| Tareas manuales pendientes de 002 (T159, T167–T177 y las comprobaciones de T178 y T179)                                                                                               | Pasan a esta versión (Assumptions).                                                                                                                                        |

### Functional Requirements

**Vehículos**

- **FR-001** _(RF1)_: Al iniciar sesión, al confirmar el email y al abrir Guantera con la sesión iniciada, el sistema debe mostrar "Mis vehículos" con los vehículos de la cuenta, según RN3. Solo se ve directamente la pantalla de un vehículo si se abre su dirección con la sesión iniciada (FR-006). Después de iniciar sesión siempre se va a "Mis vehículos", aunque antes estuviera abierto un vehículo. Con la sesión iniciada, las pantallas para crear una cuenta, iniciar sesión y recuperar la contraseña llevan a "Mis vehículos". Reemplaza FR-001 de v1 y FR-015 de v2.
- **FR-002** _(RF2)_: El sistema debe permitir agregar un vehículo desde "Mis vehículos" con el botón Agregar vehículo, que abre la pantalla Agregar vehículo. La patente sigue RN1 de v1, RN1 y RN2. Al guardar, se abre la pantalla del vehículo nuevo. Con Cancelar se vuelve a "Mis vehículos" sin agregar nada y sin pedir confirmación. Reemplaza FR-002 de v1.
- **FR-003** _(RF3)_: "Mis vehículos" debe mostrar cada vehículo con su patente y su cantidad de services, según RN3. Cada vehículo se toca para abrir su pantalla, y la lista no tiene otras acciones sobre los vehículos.
- **FR-004** _(RF4)_: Al elegir un vehículo, el sistema debe mostrar su pantalla, igual que la pantalla principal de v1: la patente como título, sus services en el orden de RN6 de v1 y los botones Cargar service, Descargar libreta, Corregir patente y Eliminar vehículo. Lo que se carga, edita o elimina desde esa pantalla pertenece solo a ese vehículo.
- **FR-005** _(RF5)_: La pantalla de un vehículo debe tener el botón Volver a Mis vehículos, que lleva a "Mis vehículos" en un solo toque. El formulario de un service no lo tiene: Guardar y Cancelar vuelven a la pantalla del vehículo, como en FR-007 de v1.
- **FR-006** _(RF6)_: Cada vehículo tiene su propia dirección en Guantera. Al actualizar la pantalla, o al abrir esa dirección con la sesión de la cuenta, se ve ese vehículo. La dirección no cambia al corregir la patente. La dirección de un vehículo eliminado o de otra cuenta muestra "No encontramos lo que buscás." con el botón Volver a Mis vehículos, y ningún dato (CL8).
- **FR-007**: Corregir la patente (FR-003 de v1) debe cumplir RN2. Si la patente nueva es la de otro vehículo de la cuenta, no se guarda, se muestra el mensaje de RN2 y queda la anterior. Corregir no cambia el lugar del vehículo en "Mis vehículos".
- **FR-008**: Eliminar un vehículo (FR-004 de v1) debe borrar solo ese vehículo y sus services, después de la misma confirmación de v1. Al confirmar, se vuelve a "Mis vehículos" sin ningún mensaje. Los demás vehículos y sus services no cambian.

**Cuenta**

- **FR-009**: "Entraste como [email]" y los botones Cerrar sesión y Eliminar cuenta deben estar en "Mis vehículos", también cuando la cuenta no tiene vehículos, y en ninguna otra pantalla. Van arriba, debajo del título y antes de Agregar vehículo y la lista (RN3). Reemplaza dónde los ubicaban FR-004, FR-006 y FR-012 de v2.
- **FR-010** _(RN9 de v2)_: Eliminar la cuenta debe borrar todos sus vehículos con todos sus services, con el texto de confirmación de "Textos de la interfaz". El resto de RN9 de v2 sigue igual.
- **FR-011**: Cada cuenta de v2 que tenga un vehículo debe conservarlo con todos sus services. Ese vehículo aparece primero en "Mis vehículos".

**Libreta**

- **FR-012** _(RF7)_: La libreta se descarga desde la pantalla de cada vehículo y debe incluir solo los services de ese vehículo, según RN7 de v1: la portada lleva su patente y su cantidad de services, y el archivo se llama guantera-[patente sin espacios].pdf. Si ese vehículo no tiene services, se muestra "Todavía no cargaste ningún service." y no se descarga nada, aunque otros vehículos de la cuenta tengan.

**Datos y dos dispositivos**

- **FR-013** _(RN5)_: El sistema debe aplicar RN5 a los cambios hechos desde dos dispositivos a la vez.
- **FR-014**: Cada vez que se entra a "Mis vehículos" deben verse los vehículos y las cantidades de services guardados en la cuenta en ese momento. Un cambio hecho en otro dispositivo se ve al actualizar la pantalla o al volver a entrar, no solo (FR-014 de v2).
- **FR-015**: "Mis vehículos" y la pantalla Agregar vehículo siguen FR-018 y FR-025 de v2. Mientras se carga la lista se ve "Cargando…". Si no carga por falta de conexión, aparece "No se pudo cargar. Revisá tu conexión e intentá de nuevo." con el botón Reintentar. Al agregar un vehículo sin conexión, aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo." y no se borra lo escrito. Mientras se guarda, el botón dice "Guardando…" y no se puede volver a tocar.
- **FR-016** _(RN4)_: El sistema debe cumplir los tiempos de RN4.

**Dispositivos, idioma y accesibilidad**

- **FR-017**: Las pantallas "Mis vehículos" y Agregar vehículo, y el botón Volver a Mis vehículos, deben cumplir FR-022 de v2: se usan completos desde un celular de 320 píxeles de ancho, están en español de Argentina con voseo, usan exactamente los textos de esta spec y cumplen WCAG 2.2 nivel AA, también con teclado, TalkBack, VoiceOver y la letra agrandada al 200 %.

### Reglas de negocio

#### RN1. Cantidad de vehículos

- Una cuenta puede tener entre 0 y 20 vehículos.
- Si ya tiene 20 y se intenta agregar otro, se muestra "Llegaste al máximo de 20 vehículos." y no se agrega.
- El mensaje aparece al tocar Agregar vehículo, sin abrir la pantalla Agregar vehículo. Si la pantalla mostraba menos de 20 porque el último se agregó desde otro dispositivo, el mensaje aparece al tocar Guardar (CL10).
- Si la cuenta tiene 20 vehículos y además la patente está repetida, se muestra el mensaje de esta regla, no el de RN2.
- Ejemplo: con 19 vehículos se agrega el número 20. Con 20, al tocar Agregar vehículo aparece el mensaje. Si se elimina uno, se puede agregar otro.

#### RN2. Patente repetida en la misma cuenta

- Una cuenta no puede tener dos vehículos con la misma patente. Se compara con las reglas de RN1 de v1, así que "ab-123-cd" y "AB 123 CD" son la misma patente.
- Ejemplo: si la cuenta tiene AB 123 CD y se intenta agregar "ab123cd", se muestra "Ya tenés un vehículo con esa patente." y no se agrega.
- La misma regla vale al corregir una patente. Corregirla a la misma patente escrita de otra forma, por ejemplo "a-123-bcd" para A 123 BCD, no cuenta como repetida (CL9).
- Un vehículo eliminado no cuenta: su patente se puede volver a agregar, y es un vehículo nuevo, sin services (CL12).
- Cuentas distintas sí pueden tener la misma patente, como dice RN6 de v2.

#### RN3. Pantalla "Mis vehículos"

- Los vehículos aparecen en el orden en que se agregaron: el primero, arriba. Corregir una patente no cambia ese orden. El vehículo que una cuenta tenía en v2 es el primero (FR-011).
- Cada vehículo se muestra con su patente en el formato de RN1 de v1 y su cantidad de services: "AB 123 CD · 5 services", "A 123 BCD · 1 service" o "123 ABC · Sin services". Desde 1.000, la cantidad lleva punto de miles: "AB 123 CD · 1.000 services" (CL11).
- Sin vehículos, se muestra "Todavía no agregaste ningún vehículo." junto con el botón Agregar vehículo.
- La pantalla tiene, de arriba abajo: el título, "Entraste como [email]" con los botones Cerrar sesión y Eliminar cuenta (FR-009), el botón Agregar vehículo y la lista de vehículos. Sin vehículos, el mensaje va en el lugar de la lista. Así se ve enseguida con qué cuenta se entró, y Cerrar sesión está a mano aunque haya 20 vehículos.

#### RN4. Rendimiento

- "Mis vehículos" aparece en menos de 1 segundo, tanto con 1 vehículo como con 20 vehículos de 100 services cada uno.
- Este tiempo se cumple también con los 1.000 dueños simultáneos de RN8 de v2.
- La lista de services de un vehículo sigue el tiempo de RN8 de v2, menos de 1 segundo con 1 y con 100 services, también en una cuenta con 20 vehículos. Agregar y eliminar un vehículo son "guardar" y "eliminar" para RN8 de v2: tardan menos de 1 segundo, también con los 1.000 dueños simultáneos.
- Cómo se mide, igual que en RN8 de v2:
  - **Con 1.000 dueños** (CA17): la prueba mide cuánto tarda Guantera en responder cada acción, sin contar la red ni el celular del dueño. El 95 % de las veces, cada acción, "Mis vehículos" incluida, tiene que cumplir su tiempo, y ninguna puede terminar en error. El perfil de la prueba está en Assumptions.
  - **En el celular** (CA16): en el celular de referencia de v1, con datos móviles 4G y Guantera ya abierta antes en ese celular. "Mis vehículos" se mide desde que se toca el ícono o el enlace de Guantera hasta que se ve. La lista de services de un vehículo, desde que se toca el vehículo en "Mis vehículos" hasta que se ve.

#### RN5. Cambios desde dos dispositivos a la vez

- Si se agrega la misma patente desde dos dispositivos al mismo tiempo, se agrega una sola vez. El otro dispositivo muestra el mensaje de RN2.
- Si la cuenta tiene 19 vehículos y se agrega uno desde cada dispositivo al mismo tiempo, se agrega uno solo. El otro dispositivo muestra el mensaje de RN1.
- Si se agregan dos patentes distintas al mismo tiempo y con eso no se pasa de 20, se agregan las dos, en el orden en que llegaron a la cuenta.
- Si se corrige la patente del mismo vehículo desde dos dispositivos, queda la última que se guardó. Si una corrección y un agregado llevan a la misma patente al mismo tiempo, se guarda uno solo y el otro dispositivo muestra el mensaje de RN2.
- Si se cargan services al mismo tiempo en vehículos distintos, uno desde cada dispositivo, se guardan los dos, cada uno en su vehículo.
- Si se elimina un vehículo que está abierto en otro dispositivo, la próxima acción en ese dispositivo muestra "Este vehículo fue eliminado desde otro dispositivo." y vuelve a "Mis vehículos". Esa acción puede ser cargar, editar o eliminar un service, corregir la patente o descargar la libreta. No se guarda ni se descarga nada, y el mensaje se ve en "Mis vehículos", que ya no muestra ese vehículo.
- Si ese dispositivo elimina el vehículo que ya se eliminó, vuelve a "Mis vehículos" sin ningún mensaje de error (CL14). Si toca Volver a Mis vehículos, ve la lista sin ese vehículo y sin mensaje. Si actualiza la pantalla del vehículo, ve "No encontramos lo que buscás." (CL13).
- Esta regla reemplaza lo que RN7 de v2 dice del vehículo eliminado y de la patente registrada desde dos dispositivos. El resto de RN7 de v2 sigue vigente dentro de cada vehículo.

### Textos de la interfaz

Siguen vigentes todos los textos de v1 y v2, salvo los que esta tabla agrega o reemplaza.

| Situación                                      | Texto                                                                                                                                                                                                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pantalla Mis vehículos                         | Título: Mis vehículos — Texto: Entraste como [email] — Botones: Cerrar sesión, Eliminar cuenta, Agregar vehículo, en el orden de RN3 — Cada vehículo se toca para abrirlo                                                                                     |
| Cada vehículo de la lista                      | [patente] · [cantidad] services, [patente] · 1 service o [patente] · Sin services. Ejemplos: "AB 123 CD · 5 services", "A 123 BCD · 1 service", "123 ABC · Sin services"                                                                                      |
| Mis vehículos sin vehículos                    | Todavía no agregaste ningún vehículo.                                                                                                                                                                                                                         |
| Mientras se carga Mis vehículos                | Cargando…                                                                                                                                                                                                                                                     |
| Sin conexión al cargar Mis vehículos           | No se pudo cargar. Revisá tu conexión e intentá de nuevo. — Botón: Reintentar                                                                                                                                                                                 |
| Pantalla Agregar vehículo                      | Título: Agregar vehículo — Campo: Patente — Botones: Guardar, Cancelar. Reemplaza la pantalla de la patente de v1 y v2 ("Ingresá la patente de tu vehículo")                                                                                                  |
| Espera en el botón Guardar de Agregar vehículo | Guardando…                                                                                                                                                                                                                                                    |
| Cuenta con 20 vehículos                        | Llegaste al máximo de 20 vehículos.                                                                                                                                                                                                                           |
| Patente repetida en la cuenta                  | Ya tenés un vehículo con esa patente.                                                                                                                                                                                                                         |
| Pantalla del vehículo                          | Título: la patente (por ejemplo, AB 123 CD) — Botones: Volver a Mis vehículos, Cargar service, Descargar libreta, Corregir patente, Eliminar vehículo. Ya no muestra Entraste como [email], Cerrar sesión ni Eliminar cuenta                                  |
| Vehículo eliminado desde otro dispositivo      | Este vehículo fue eliminado desde otro dispositivo. (el mismo texto de v2)                                                                                                                                                                                    |
| Dirección de otra cuenta o que no existe       | No encontramos lo que buscás. — Botón: Volver a Mis vehículos. Reemplaza el botón Ir al inicio de v2                                                                                                                                                          |
| Pantalla Eliminar cuenta                       | Título: Eliminar cuenta — Texto: ¿Eliminar tu cuenta? Se borran tu email, tus vehículos y todos sus services. No se puede deshacer. Si querés una copia, descargá la libreta de cada vehículo antes. — Campo: Contraseña — Botones: Eliminar cuenta, Cancelar |

### Key Entities

- **Cuenta**: la misma de v2, pero tiene de 0 a 20 vehículos (RN1).
- **Vehículo**: pertenece a una sola cuenta. Su único dato sigue siendo la patente, en el formato de RN1 de v1, que no se repite dentro de la cuenta (RN2). Además se conoce en qué orden se agregó, solo para el orden de RN3. Ese orden no se muestra. Tiene su propia dirección, que no cambia al corregir la patente (FR-006). Tiene cero o más services.
- **Service**: el mismo de v2. Pertenece a un solo vehículo y no se puede pasar a otro.
- **Libreta**: la misma de v1, de un solo vehículo. Se arma con lo guardado en ese vehículo al descargarla. Guantera no la guarda.
- **Sesión, enlaces, copia de seguridad y entrada del registro de actividad**: los mismos de v2.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Desde el celular de referencia, con la sesión abierta y 20 vehículos en la cuenta, el dueño carga un service en el último vehículo de "Mis vehículos" en menos de 1 minuto, desde que abre Guantera hasta que lo ve en la lista de ese vehículo, como en SC-007 de v2.
- **SC-002**: Desde la pantalla de un vehículo se llega a la de otro con dos toques: Volver a Mis vehículos y el otro vehículo. _(HU3, CA7)_
- **SC-003**: En el celular de referencia con datos móviles 4G, "Mis vehículos" aparece en menos de 1 segundo con 1 vehículo y con 20 vehículos de 100 services cada uno, desde que se toca el ícono o el enlace de Guantera, con Guantera ya abierta antes en ese celular. En esa cuenta, la lista de services de un vehículo aparece en menos de 1 segundo desde que se lo toca en "Mis vehículos". _(CA16, RN4)_
- **SC-004**: La prueba de 1.000 dueños simultáneos, con el perfil de Assumptions, informa que, para cada acción de RN8 de v2, para "Mis vehículos" y para agregar y eliminar un vehículo, el 95 % de las veces se cumplió su tiempo. También informa que ninguna acción terminó en error, que ningún dueño recibió datos de otra cuenta y que ninguna lista ni libreta tuvo services de otro vehículo. _(CA17, RN4)_
- **SC-005**: Con tres vehículos con services distintos, la lista y la libreta de cada uno tienen solo sus propios services, y las cantidades de "Mis vehículos" coinciden con cada lista. _(CA4, CA5, CA6, CA12)_
- **SC-006**: Después de las pruebas de CA14 y CL5 desde dos dispositivos, y de actualizar la pantalla, ninguna cuenta tiene una patente dos veces ni más de 20 vehículos.
- **SC-007**: Cada cuenta de v2 que tenía un vehículo lo ve en v3 primero en "Mis vehículos", con todos sus services: no se pierde ninguno. _(FR-011)_
- **SC-008**: Los criterios CA1–CA17 de esta spec y los de v1 y v2 que siguen vigentes se cumplen al usar la app como lo haría el dueño, desde un celular y desde una computadora.
- **SC-009**: "Mis vehículos", la pantalla Agregar vehículo y el botón Volver a Mis vehículos se usan enteros solo con el teclado en una computadora y solo con TalkBack o VoiceOver en un celular. A 320 píxeles y con la letra al 200 % no se corta ni se tapa nada. _(FR-017)_

## Assumptions

- Siguen valiendo los supuestos de v1 y v2: navegadores, celular de referencia con datos móviles 4G, conexión a internet necesaria para abrir Guantera, "hoy" como fecha del dispositivo, quien recibe la libreta, cuentas que no vencen y servicio de envío de emails.
- **Prueba de 1.000 dueños** (RN4, CA17, SC-004): reemplaza el perfil de v2. Son 1.000 cuentas confirmadas distintas. La mitad tiene 1 vehículo con 1 service y la otra mitad, 20 vehículos con 100 services cada uno, en total unos 1.000.500 services. Durante 10 minutos, cada dueño simulado repite iniciar sesión, ver "Mis vehículos", elegir un vehículo y ver su lista, cargar un service, editarlo, eliminarlo y descargar la libreta. Las cuentas con 1 vehículo, además, agregan un vehículo nuevo en cada vuelta y lo eliminan al final, así terminan la vuelta con su único vehículo. Las cuentas con 20 no agregan, porque ya están en el máximo. Hay unos 30 segundos entre una acción y la siguiente, unas 33 acciones por segundo en total. Las cuentas con 20 vehículos eligen un vehículo distinto en cada vuelta. Se hace en un entorno igual al de producción. La prueba comprueba que cada respuesta tiene solo datos de la cuenta y del vehículo que se pidieron.
- Pasar de un vehículo a otro es volver a "Mis vehículos" y elegir el otro, con dos toques. No hay un selector de vehículos en la pantalla del vehículo. Es lo más simple que cumple HU3 y RF5 (principio 1 de la constitución).
- En "Mis vehículos" los vehículos solo se abren. Corregir la patente y eliminar el vehículo siguen en la pantalla del vehículo, como en v1.
- El máximo de 20 vehículos alcanza para un dueño particular. Más de 20 queda fuera de alcance.
- El vehículo sigue teniendo un solo dato, la patente (principio 5 de la constitución). v3 no pide ningún dato nuevo.
- Las cuentas de v2 tienen como máximo un vehículo, que pasa a ser el primero de "Mis vehículos" (FR-011).
- Copias de seguridad (RN11 de v2): si se restaura una copia, un vehículo eliminado en las últimas 24 horas puede volver a aparecer con sus services, igual que un service (CL28 de v2). Una cuenta eliminada sigue sin volver nunca.
- Registro de actividad (RN13 de v2): no cambia. No suma eventos de vehículos y sigue sin guardar datos del vehículo, tampoco la patente.
- La libreta no cambia: siguen RN7 de v1 y el contrato `001-libreta-services/contracts/libreta-pdf.md`. Solo cambia de qué vehículo salen los services.
- Las verificaciones manuales que quedaron pendientes de v2 (T159 y T167–T177 de [tasks.md de v2](../002-cuentas-sincronizacion/tasks.md), con las comprobaciones de T178 y T179 que suma su Fase 11) se hacen en esta versión, sobre v3. Donde nombran la pantalla de la patente o la principal, se usan "Mis vehículos", Agregar vehículo o la pantalla del vehículo. La prueba de carga de T171 se hace con el perfil de esta spec. Las tareas de esta versión las incluyen.

### Fuera de alcance

- Pagos y planes.
- Más de 20 vehículos por cuenta.
- Ponerle un nombre o apodo a un vehículo.
- Datos del vehículo además de la patente: tipo, marca, modelo, año o color, igual que en v1.
- Ordenar, buscar o filtrar vehículos.
- Un selector para pasar de un vehículo a otro sin volver a "Mis vehículos".
- Recordar al iniciar sesión cuál fue el último vehículo que se vio.
- Mover un service de un vehículo a otro.
- Descargar una libreta con varios vehículos juntos.
- Compartir un vehículo con otra cuenta.
- Totales o comparaciones entre vehículos.
- Todo lo que ya estaba fuera de alcance en v1 y v2, salvo "Más de un vehículo": usar Guantera sin conexión o sin cuenta, iniciar sesión con Google, Facebook u otros servicios, verificación en dos pasos, cambiar el email de la cuenta, cambiar la contraseña sin la recuperación por email, ver o cerrar las sesiones de otros dispositivos (salvo al crear una contraseña nueva o al eliminar la cuenta), pedir otros datos personales, pasar a la cuenta los datos de v1, transferir el historial de una patente a otra cuenta, ver los cambios de otro dispositivo sin actualizar la pantalla, una página de privacidad o de términos, avisos por email de inicios de sesión o cambios de contraseña, importar datos, otros datos del service, recordatorios, totales o estadísticas, buscar o filtrar services, compartir la libreta desde la app, verificar la patente en un registro oficial, otros idiomas o monedas y la accesibilidad de la libreta PDF.
