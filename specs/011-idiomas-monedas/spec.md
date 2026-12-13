# Feature Specification: Guantera v11 — Inglés de Estados Unidos y moneda de cada service

**Feature Branch**: `011-idiomas-monedas`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "Especificación: Guantera v11. Suma el inglés de Estados Unidos, con millas y fechas MM/DD/YYYY, como segundo idioma: el español rioplatense sigue siendo el original y el predeterminado. El idioma se elige según el navegador en la primera visita, con un botón en las pantallas sin sesión y con la tarjeta "Idioma" de "Mi perfil", y queda guardado en la cuenta. Además, cada service guarda la moneda de su costo: peso argentino (ARS) o dólar estadounidense (USD). Incluye objetivo, usuarios, HU1–HU5, RF1–RF11, RN1–RN13, CA1–CA29, CL1–CL10, los cambios sobre v1 a v10 y lo que queda fuera de alcance."

**Base**: esta spec cambia [Guantera v1](../001-libreta-services/spec.md), [Guantera v2](../002-cuentas-sincronizacion/spec.md), [Guantera v4](../004-diseno-busqueda/spec.md), [Guantera v6](../006-mi-perfil/spec.md), [Guantera v7](../007-iconos/spec.md), [Guantera v9](../009-kilometraje-actual/spec.md) y [Guantera v10](../010-acciones-vehiculo/spec.md), y suma la versión en inglés de los textos de todas las specs anteriores, también de [Guantera v3](../003-varios-vehiculos/spec.md), [Guantera v5](../005-listas-paginadas/spec.md) y [Guantera v8](../008-mantenimiento-tecnico/spec.md). Todo lo de v1 a v10 sigue vigente salvo lo que indica la sección [Cambios sobre v1 a v10](#cambios-sobre-v1-a-v10). Las referencias a las otras specs dicen siempre "de v1" a "de v10" (por ejemplo, "RN3 de v6"). Sin esa aclaración, el número es de esta spec.

**Constitución**: esta spec se apoya en la versión 3.0.0, enmendada el 2026-12-13 a pedido del dueño antes de escribirla. El principio 2 pasó de "Español de Argentina" a "Idiomas y mercado": dos idiomas, cada uno con sus formatos, las distancias guardadas en kilómetros, cada costo con su moneda y todo texto nuevo en los dos idiomas.

Como en v4 a v10, las medidas en px corresponden al tamaño de letra normal del navegador, que es de 16 px, y "celular", "tablet" y "computadora" son los anchos de pantalla de RN3 de v4. Los colores son los de RN1 de v4. Las direcciones se escriben como se ven después del "#" de la barra del navegador, como en v8.

## Clarifications

### Session 2026-12-13

Preguntas hechas antes de redactar la spec, a pedido del dueño. Todas se respondieron con la opción recomendada.

- Q: Hoy Guantera solo acepta patentes argentinas, y la descripción las deja sin traducir. Un dueño estadounidense con un auto patentado en EE.UU. no podría agregarlo. ¿Qué patentes acepta v11? → A: Solo las argentinas, como hasta v10. El dueño que habla inglés tiene un auto patentado en Argentina: vive acá o lo compró acá. Las patentes de otros países quedan fuera de alcance. Queda en "Contexto y usuarios", RN4, CL23 y "Fuera de alcance".
- Q: De v1 a v10 hay unos 175 textos y 3 emails, y CLAUDE.md dice que los textos se copian tal cual de la spec. ¿Dónde queda la versión en inglés de cada uno? → A: En una tabla completa en esta spec, con cada texto en español y su versión en inglés, escrita con el glosario (RN8) y el tono (RN9). El dueño la revisa antes del plan, y el código la copia tal cual. Queda en "Textos de la interfaz".
- Q: El principio 2 de la constitución (v2.0.1) choca con v11, y la constitución gana sobre la spec. ¿Cuándo se enmienda? → A: Antes de escribir la spec, con el texto del dueño tal cual, como versión 3.0.0 (MAJOR, porque redefine un principio). Ya está hecho.
- Q: Ann tiene la cuenta en inglés y entra desde una computadora con el navegador en español. Cuando cierra sesión, elimina la cuenta o la sesión se cierra sola, ¿en qué idioma queda la pantalla sin sesión? → A: Sigue en inglés. El idioma nunca cambia solo al salir, porque los mensajes de salida ("Your session ended. Log in again.", "Your account was deleted.") los lee quien los provocó. Ese navegador recuerda el inglés, como si se hubiera elegido a mano, y quien venga después tiene el botón "Español". Queda en RN2 y CL11.
- Q: La moneda que viene elegida es la del último service del vehículo. Si ese último service no tiene costo, ¿qué moneda viene elegida? → A: La del service más reciente que tenga costo. La moneda se guarda solo junto con un costo: una moneda elegida con el costo vacío no queda en ningún lado. Si ningún service tiene costo, viene ARS en español y USD en inglés. Queda en RN7, FR-013, CL6, CL14 y CL15.
- Q: En inglés, 45.001 km se ven como 27,962 mi, y 27,962 mi se guardan como 45.000 km. Si en inglés se edita un service solo para cambiar "Work done", o se toca "Save" en "Update mileage" (que viene completo) sin cambiar el número, ¿qué pasa con los kilómetros guardados? → A: No cambian. Si el número de millas no se tocó, quedan los mismos kilómetros de antes. Así el kilometraje actual no se mueve por editar un service (RN3 de v9), y ningún dato cambia por pasar de un idioma al otro. Queda en RN6, FR-014, CL12 y CL13.
- Q: Dos textos de v1 hablan de pesos: "El costo tiene que ser un monto en pesos, con hasta 2 decimales." y "El costo no puede superar $ 999.999.999,99.". Con USD elegido quedan mal. ¿Cómo quedan en español? → A: "El costo tiene que ser un monto con hasta 2 decimales." y "El costo no puede superar [máximo].", con el máximo en la moneda elegida: "$ 999.999.999,99" con ARS, igual que hoy, o "US$ 999.999.999,99" con USD. En inglés, lo mismo con los formatos de RN7. Queda en RN7, CL16 y "Textos de la interfaz".

### Session 2026-12-13 (clarify)

Preguntas de `/speckit-clarify`.

- Q: CA16 pide que el título de la pestaña esté en el idioma elegido, pero hoy la pestaña dice solo "Guantera", el nombre, en todas las pantallas. ¿Qué dice la pestaña en v11? → A: Solo "Guantera", igual que hoy, en los dos idiomas. CA16 se cumple sin cambios, y no se suman títulos por pantalla. Queda en RN4, el escenario 3 de la User Story 6 y Assumptions.
- Q: La tarjeta "Idioma" de "Mi perfil" cambia el idioma "al elegir", y las otras tarjetas tienen un botón que abre una ventana. ¿Cómo se ve y se usa? → A: Con las dos opciones dentro de la tarjeta, una debajo de la otra, con la actual marcada. Tocar la otra la guarda al instante, sin botón "Guardar", sin ventana y sin dirección propia. Queda en RN3, el escenario 4 de la User Story 2 y Assumptions.
- Q: En un celular de 320 px con la letra al 200 %, el selector de moneda y el monto no entran en una fila. ¿Qué pasa ahí? → A: Solo cuando no entran, el monto pasa debajo del selector, a todo el ancho, y el selector queda del ancho de su código. Con la letra normal siguen en una fila desde 320 px. Queda en RN7, CL24 y Assumptions.
- Q: Alguien crea su cuenta en español y, en "Confirmá tu email", antes de confirmar, toca "English". ¿Qué cambia? → A: Solo la pantalla y lo que recuerda ese navegador. La cuenta sigue en español: el reenvío del enlace va en español y, al confirmar, Guantera pasa a español. El idioma de la cuenta se cambia después, en "Mi perfil". Sin sesión, nada cambia la cuenta. Queda en RN3, RN10 y CL26.
- Q: En v6 y v9, las acciones nuevas se sumaron a la prueba de 1.000 dueños. ¿Esa prueba cambia en v11? → A: Sí. La mitad de las cuentas queda en inglés, una parte de los services se carga en USD y cada dueño cambia el idioma una vez, como se sumaron las acciones de v6 y v9. Así RN13 se comprueba con datos de v11. Queda en RN13 y SC-009.

## User Scenarios & Testing _(mandatory)_

### Contexto y usuarios

Guantera existe solo en español de Argentina, con kilómetros y pesos. Un dueño que no habla español no puede usarla, y un service pagado en dólares no se puede registrar bien.

Guantera v11 suma el inglés de Estados Unidos. El español rioplatense sigue siendo el idioma original y el predeterminado. Cada idioma usa sus propios formatos: en español, fechas DD/MM/AAAA y kilómetros; en inglés, fechas MM/DD/YYYY y millas. Además, al cargar un service se elige en qué moneda se pagó: pesos argentinos o dólares estadounidenses.

- **Dueño que habla español**: el mismo de v10. Sigue viendo kilómetros y fechas DD/MM/AAAA.
- **Dueño que habla inglés**: lee en inglés de Estados Unidos y espera fechas como 03/15/2026, números como 45,000 y distancias en millas. Su vehículo tiene patente argentina, como todos los de Guantera (aclaración del 2026-12-13).
- **Quien recibe la libreta**: la recibe en el idioma, y con las unidades, en que la descargó el dueño.

Usos reales:

- Un estadounidense que vive en Argentina abre Guantera con el navegador en inglés y ve todo en inglés, con millas y fechas como en su país.
- Un dueño paga un service en dólares y lo carga en dólares. El de la semana anterior, que pagó en pesos, sigue en pesos.
- Un dueño le vende el auto a un extranjero. Cambia el idioma a inglés, descarga la libreta y se la manda, en millas.

### User Story 1 - Usar Guantera en inglés, con millas y fechas de Estados Unidos (Priority: P1)

(HU1) Un dueño que habla inglés abre Guantera y la encuentra entera en inglés: pantallas, ventanas, avisos, globos y lo que anuncia el lector de pantalla. Las fechas son MM/DD/YYYY, los números llevan coma de miles y las distancias están en millas, tanto al leerlas como al escribirlas.

**Why this priority**: Es el objetivo de la versión. Sin esto, un dueño que no lee español no puede usar Guantera.

**Independent Test**: Con el navegador en inglés, abrir Guantera por primera vez, crear una cuenta, agregar un vehículo, cargar y editar services en millas, actualizar el kilometraje y recorrer todas las pantallas, ventanas, confirmaciones, avisos y globos.

**Acceptance Scenarios**:

1. **Dado** un navegador en inglés, en cualquiera de sus variantes, **cuando** se abre Guantera por primera vez, **entonces** la pantalla de iniciar sesión dice "Log in", en inglés. _(CA1, RN2, CL1)_
2. **Dado** un navegador en español, en portugués o en cualquier otro idioma, **cuando** se abre Guantera por primera vez, **entonces** se ve en español, como en v10. _(CA1, RN2, CL2)_
3. **Dado** un service del 15/03/2026 a 45.000 km, **cuando** se mira en inglés, **entonces** su tarjeta muestra "03/15/2026" y "27,962 mi", y su botón de editar se anuncia "Edit service from 03/15/2026 at 27,962 mi". _(CA9, CA17, RN5, RN6)_
4. **Dado** Guantera en inglés, **cuando** se carga un service con "30,000" en "Mileage" y después se pasa a español, **entonces** se ve "48.280 km". Al volver a inglés, se ve otra vez "30,000 mi". _(CA10, RN6)_
5. **Dado** Guantera en inglés, **cuando** se carga "1,242,743" en "Mileage" y se toca "Save", **entonces** aparece "Mileage can't be more than 1,242,742 mi." y no se guarda nada. Con "1,242,742", se guarda. _(CA12, RN6)_
6. **Dado** Guantera en inglés, **cuando** se carga "45.5" en "Mileage" y se toca "Save", **entonces** aparece "Mileage must be a whole number, with no decimals." y no se guarda nada. _(CA13, RN5)_
7. **Dado** Guantera en inglés, **cuando** se miran el kilometraje actual, el último service y las tarjetas de "My vehicles", **entonces** todas las distancias están en millas. La pista de "Update mileage" dice "What your dashboard shows today, in miles.". _(CA11, RN6)_
8. **Dado** un vehículo con 35 services, en inglés, **cuando** se mira su lista, **entonces** el paginador dice "Page 1 of 4", el filtro dice "All years" y, al filtrar, el contador dice, por ejemplo, "Showing 10 of 35 services". _(CA14, RN8)_
9. **Dado** Guantera en inglés en la computadora, **cuando** se escribe "03/15/2026" en "Date", **entonces** se guarda el 15 de marzo de 2026. **Cuando** se escribe "15/03/2026", aparece "That date isn't valid. Use the MM/DD/YYYY format." y no se guarda nada. _(CL4, RN5)_
10. **Dado** Guantera en inglés, **cuando** se recorren todas las pantallas, ventanas, confirmaciones, avisos, globos y estados vacíos, **entonces** ninguno muestra textos en español, salvo lo que escribió el dueño y el nombre "Guantera". _(CA8, RN4)_
11. **Dado** un service de 45.001 km, **cuando** en inglés se edita solo su "Work done" y se guarda, **entonces** en español sigue mostrando "45.001 km" y el kilometraje actual no cambia. _(CL12, RN6, aclaración del 2026-12-13)_

---

### User Story 2 - Elegir el idioma y que se recuerde en todos los dispositivos (Priority: P1)

(HU2) Sin sesión, el dueño cambia de idioma con un botón al pie de la tarjeta. Con sesión, lo elige en "Mi perfil", y queda guardado en su cuenta: al iniciar sesión en cualquier dispositivo, Guantera pasa a ese idioma.

**Why this priority**: Sin una forma de elegirlo, el idioma dependería solo del navegador, y no se podría descargar la libreta en inglés desde un navegador en español.

**Independent Test**: Cambiar de idioma con el botón de la pantalla de iniciar sesión, crear una cuenta, entrar desde otro navegador en el otro idioma, cambiar el idioma en "Mi perfil", actualizar la pantalla en el otro dispositivo y cerrar sesión.

**Acceptance Scenarios**:

1. **Dado** la pantalla de iniciar sesión en español, con un email escrito, **cuando** se toca "English", **entonces** la pantalla pasa al instante a inglés, el botón pasa a decir "Español" y el email sigue en su campo. _(CA2, RN3)_
2. **Dado** que se eligió "English" a mano en un navegador, **cuando** se vuelve a abrir Guantera en ese navegador sin sesión, **entonces** se ve en inglés, aunque el navegador esté en español. _(RN2)_
3. **Dado** que se crea una cuenta mientras se ve en inglés, **cuando** se inicia sesión con ella en otro dispositivo con el navegador en español, **entonces** "Iniciá sesión" se ve en español y, al entrar, Guantera pasa a inglés. _(CA3, RN2)_
4. **Dado** "Mi perfil" en español, **cuando** se mira, **entonces** la tarjeta "Idioma" está después de "Contraseña" y antes de "Eliminar cuenta", con "Español (Argentina)" y "English (United States)" una debajo de la otra, y la primera marcada. No tiene botón "Guardar". _(RF6, RN3, aclaración del 2026-12-13, clarify)_
5. **Dado** esa tarjeta, **cuando** se elige "English (United States)", **entonces** en menos de 1 segundo toda la aplicación pasa a inglés, sin cerrar la sesión, y aparece el aviso "Language updated.". _(CA4, CA28, RN3, RN13)_
6. **Dado** que el idioma se cambió en la computadora, **cuando** se actualiza la pantalla en el celular con la sesión iniciada, **entonces** el celular se ve en el idioma nuevo. _(CA5, RF7)_
7. **Dado** una cuenta creada antes de v11, **cuando** se inicia sesión, **entonces** Guantera se ve en español, aunque el navegador esté en inglés. _(CA6)_
8. **Dado** el botón de las pantallas sin sesión y la tarjeta "Idioma", **cuando** se miran, **entonces** no tienen banderas, y cada idioma aparece con su nombre en su propio idioma. _(CA7, RN1)_
9. **Dado** una cuenta en inglés abierta en un navegador en español, **cuando** se cierra sesión, **entonces** la pantalla de iniciar sesión sigue en inglés, y ese navegador la sigue mostrando en inglés hasta que se toque "Español". _(CL11, RN2, aclaración del 2026-12-13)_

---

### User Story 3 - La moneda de cada service (Priority: P1)

(HU3) Al cargar o editar un service, el dueño elige en qué moneda lo pagó: pesos argentinos o dólares estadounidenses. Cada costo se ve siempre en su moneda, sin conversiones.

**Why this priority**: Es la otra mitad de la versión. Sin la moneda, un service pagado en dólares queda registrado como si fuera en pesos.

**Independent Test**: En un vehículo, cargar un service en USD y otro en ARS, otro sin costo, editar la moneda de uno, mirarlos en los dos idiomas y descargar la libreta.

**Acceptance Scenarios**:

1. **Dado** la ventana "Agregar service", **cuando** se mira, **entonces** debajo de "Costo (opcional)" están el selector de moneda y, a su derecha, el campo del monto, en la misma fila, sin el "$" fijo de v4. El selector muestra "ARS" o "USD" y el lector de pantalla lo anuncia como "Moneda". Al abrirlo, las opciones dicen "ARS — Peso argentino" y "USD — Dólar estadounidense". _(RF8, RN7)_
2. **Dado** un service con USD y 120, **cuando** se mira, **entonces** se ve "US$ 120,00" en español y "$120.00" en inglés. _(CA18, RN7)_
3. **Dado** un service con ARS y 85000,50, **cuando** se mira, **entonces** se ve "$ 85.000,50" en español y "ARS 85,000.50" en inglés. _(CA19, RN7)_
4. **Dado** un vehículo cuyo último service está en USD, **cuando** se abre "Agregar service", **entonces** el selector viene en USD. _(CA20, RN7)_
5. **Dado** un vehículo sin services, **cuando** se abre "Agregar service", **entonces** el selector viene en ARS en español y en USD en inglés. _(CA21, RN7)_
6. **Dado** un service cargado antes de v11, con costo, **cuando** se mira, **entonces** su costo se ve en pesos. _(CA22, FR-013)_
7. **Dado** un vehículo con un service en ARS y otro en USD, **cuando** se miran la lista y la libreta, **entonces** cada uno se ve en su moneda. _(CA23, RF9)_
8. **Dado** un service sin costo, **cuando** se mira, **entonces** su costo dice "—", sin moneda. _(CA24, CL6)_
9. **Dado** un service de ARS 50.000, **cuando** se edita, se cambia solo la moneda a USD y se guarda, **entonces** se ve "US$ 50.000,00": el número no cambia. _(CL5, RN7)_
10. **Dado** un vehículo cuyo último service no tiene costo y el anterior está en USD, **cuando** se abre "Agregar service", **entonces** el selector viene en USD. _(CL14, RN7, aclaración del 2026-12-13)_
11. **Dado** USD elegido, en español, **cuando** se carga un costo de 1.000.000.000 y se toca "Guardar", **entonces** aparece "El costo no puede superar US$ 999.999.999,99." y no se guarda nada. _(CL16, RN7, aclaración del 2026-12-13)_

---

### User Story 4 - Descargar la libreta en inglés (Priority: P2)

(HU4) El dueño descarga la libreta en el idioma que está usando, para dársela a alguien que no lee español. Lo que escribió el dueño queda tal cual.

**Why this priority**: Es uno de los usos reales de la descripción. Depende de la User Story 1 o 2, que ponen Guantera en inglés.

**Independent Test**: Con Guantera en inglés, descargar la libreta de un vehículo con kilometraje actual y services en las dos monedas, y abrirla en otro dispositivo. Repetir en español.

**Acceptance Scenarios**:

1. **Dado** Guantera en inglés y un vehículo con 3 services y kilometraje actual de 52.300 km al 08/12/2026, **cuando** se descarga la libreta, **entonces** la portada dice "Service log", "Current mileage: 32,498 mi as of 12/08/2026", "Downloaded on" con la fecha MM/DD/YYYY y "3 services recorded", cada hoja dice "Service #1", "Service #2"… y "Page 1 of 4"…, las fechas son MM/DD/YYYY, las distancias están en millas y cada costo en su moneda. _(CA26, RN11)_
2. **Dado** esa libreta, **cuando** se mira el nombre del archivo, **entonces** es el de siempre, por ejemplo guantera-AB123CD.pdf. _(RN11)_
3. **Dado** Guantera en español, **cuando** se descarga la libreta, **entonces** se ve como en v10, salvo los costos en dólares, que dicen "US$". _(CA27, RN11)_
4. **Dado** un service con "Qué se hizo" escrito en español, **cuando** se descarga la libreta en inglés, **entonces** la libreta está en inglés y ese texto se ve tal como lo escribió el dueño. _(CL7, RN4)_

---

### User Story 5 - Los emails en el idioma de la cuenta (Priority: P2)

(HU5) Los emails de Guantera llegan en el idioma de la cuenta, aunque se pidan desde una pantalla en el otro idioma.

**Why this priority**: Un dueño que no lee español no puede recuperar su contraseña ni confirmar su email si los emails llegan en español.

**Independent Test**: Con una cuenta en inglés, pedir la recuperación de la contraseña desde una pantalla en español, crear una cuenta en inglés y pedir un cambio de email, y leer cada email que llega.

**Acceptance Scenarios**:

1. **Dado** una cuenta en inglés, **cuando** se pide la recuperación de la contraseña desde una pantalla en español, **entonces** el email llega en inglés, con el asunto "Reset your Guantera password". _(CA25, RN10)_
2. **Dado** que se crea una cuenta mientras se ve en inglés, **cuando** llega el email para confirmarla, **entonces** está en inglés, con el asunto "Confirm your Guantera email". _(RN10)_
3. **Dado** una cuenta en inglés, **cuando** se pide un cambio de email, **entonces** el email al email nuevo llega en inglés, con el asunto "Confirm your new Guantera email". _(RN10)_
4. **Dado** un cambio de email pendiente, **cuando** se cambia el idioma en "Mi perfil", **entonces** el aviso del cambio pendiente pasa al idioma nuevo, y el email que ya se envió queda en el idioma anterior. _(CL8)_

---

### User Story 6 - Con lector de pantalla, pantallas chicas, letra grande y dos dispositivos (Priority: P3)

Los casos menos frecuentes funcionan igual en los dos idiomas.

**Why this priority**: Son reglas que ya rigen en v4 a v10, aplicadas al segundo idioma y al selector de moneda.

**Independent Test**: Recorrer Guantera en inglés con TalkBack o VoiceOver, mirar todas las pantallas en los dos idiomas en un celular de 320 px con la letra al 200 %, y cambiar el idioma desde dos dispositivos a la vez.

**Acceptance Scenarios**:

1. **Dado** Guantera en inglés, **cuando** se la recorre con un lector de pantalla, **entonces** lee cada pantalla con la pronunciación del inglés, y "Español" y "Español (Argentina)" con la del español. En español pasa lo mismo al revés. _(CA17, RN12)_
2. **Dado** un celular de 320 px con la letra al 200 %, **cuando** se recorren todas las pantallas en los dos idiomas, incluida la fila de moneda y monto, **entonces** ningún texto queda cortado ni superpuesto y nada se desplaza de costado. _(CA15, RN7, CL24)_
3. **Dado** Guantera en cualquiera de los dos idiomas, **cuando** se mira la pestaña del navegador, **entonces** dice "Guantera", el nombre, que no se traduce, en todas las pantallas. _(CA16, RN4, aclaración del 2026-12-13, clarify)_
4. **Dado** que se cambia el idioma desde dos dispositivos a la vez, **cuando** se actualiza la pantalla en cualquiera de los dos, **entonces** queda el último que se guardó, como en RN7 de v2. _(CL9)_
5. **Dado** Guantera en español, **cuando** se comprueban los criterios de v1 a v10 que siguen vigentes, **entonces** se siguen cumpliendo. _(CA29)_

---

### Edge Cases

Los casos CL1 a CL10 son los de la descripción. Del CL11 en adelante salen de las aclaraciones y los supuestos.

- **CL1** — El navegador está en inglés británico u otra variante de inglés: se ve en inglés de Estados Unidos, con millas (RN2).
- **CL2** — El navegador está en portugués u otro idioma: se ve en español (RN2).
- **CL3** — El dueño usa Guantera en inglés, pero su tablero marca kilómetros: tiene que cargar millas, como avisa la pista "What your dashboard shows today, in miles.". Elegir la unidad aparte del idioma queda fuera de alcance (RN6).
- **CL4** — En inglés, se escribe la fecha 15/03/2026: el mes 15 no existe, así que aparece "That date isn't valid. Use the MM/DD/YYYY format." y no se guarda nada (RN5).
- **CL5** — Se cambia la moneda de un service sin cambiar el monto: el número queda igual y solo cambia la moneda. Guantera no convierte (RN7).
- **CL6** — Se elige una moneda y el costo queda vacío: el service se guarda sin costo y sin moneda, y la moneda no se ve en ningún lado (RN7, aclaración del 2026-12-13).
- **CL7** — "Qué se hizo" está en español y la libreta se descarga en inglés: la libreta está en inglés y "Qué se hizo" se ve tal como lo escribió el dueño (RN4).
- **CL8** — Se cambia el idioma con un cambio de email pendiente: el aviso de "Mi perfil" pasa al idioma nuevo. El email que ya se envió queda en el idioma anterior (RN10).
- **CL9** — Se cambia el idioma desde dos dispositivos a la vez: queda el último que se guardó, como en RN7 de v2. El otro dispositivo lo ve al actualizar la pantalla (RF7).
- **CL10** — Un texto nuevo de una spec futura no tiene su versión en inglés: esa spec no se puede dar por terminada, porque todo texto nuevo se escribe en los dos idiomas (principio 2 de la constitución).
- **CL11** — Se cierra sesión, se elimina la cuenta o la sesión se cierra sola: la pantalla sin sesión sigue en el idioma que se estaba viendo, con sus mensajes ("Your session ended. Log in again.", "Your account was deleted."), y ese navegador lo recuerda como si se hubiera elegido a mano (RN2, aclaración del 2026-12-13).
- **CL12** — En inglés, se edita un service y no se toca el número de "Mileage": se guardan los mismos kilómetros de antes, aunque la conversión de ida y vuelta diera 1 km distinto, y el kilometraje actual no se mueve (RN6, RN3 de v9, aclaración del 2026-12-13).
- **CL13** — En inglés, se toca "Save" en "Update mileage" sin cambiar el número que viene completo: el kilometraje actual conserva sus kilómetros y toma la fecha de hoy, como en v9 al guardar el mismo número (RN6, aclaración del 2026-12-13).
- **CL14** — El último service del vehículo no tiene costo: viene elegida la moneda del service más reciente que tenga costo. Si ninguno tiene costo, ARS en español y USD en inglés (RN7, aclaración del 2026-12-13).
- **CL15** — Se edita un service con costo y se borra el monto: queda sin costo y sin moneda. Al volver a editarlo, el selector trae la moneda que vendría elegida para un service nuevo (RN7).
- **CL16** — El costo supera el máximo: el mensaje muestra el máximo en la moneda elegida y con los formatos del idioma, por ejemplo "El costo no puede superar US$ 999.999.999,99." o "Cost can't be more than ARS 999,999,999.99." (RN7, aclaración del 2026-12-13).
- **CL17** — El navegador tiene varios idiomas en su lista de preferencias: cuenta el primero. Por ejemplo, portugués primero e inglés segundo se ve en español (RN2, Assumptions).
- **CL18** — No hay conexión al elegir un idioma en "Mi perfil": aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo." en la tarjeta, en el idioma que se estaba viendo, la opción elegida vuelve a ser la de antes y nada cambia de idioma (RN3).
- **CL19** — Con la sesión iniciada, el idioma de la cuenta cambió desde otro dispositivo: al abrir o actualizar Guantera, mientras se comprueba la sesión se ve el idioma que recuerda ese navegador, y en cuanto se conoce el de la cuenta, toda la pantalla pasa a ese idioma (RF7, RN2).
- **CL20** — Se abre el enlace de un email (confirmar la cuenta, crear una contraseña nueva o cambiar el email) en un navegador en el otro idioma y sin sesión: la pantalla del enlace se ve en el idioma de ese navegador, con el botón para cambiarlo. Si el enlace inicia la sesión, como el de confirmar la cuenta, Guantera pasa al idioma de la cuenta (RN2).
- **CL21** — En español se escribe "45,000" de kilometraje, o en inglés "45.000": en cada idioma, ese separador es el de los decimales, así que aparece el mensaje de número entero sin decimales y no se guarda nada (RN5).
- **CL22** — Una distancia queda justo en el medio entre dos millas al mostrarla: se redondea hacia arriba. Por ejemplo, 12.573 km son 7,812.5 mi y se ven como 7,813 mi (RN6).
- **CL23** — Se escribe una patente de otro país, como "7ABC123": aparece el mensaje de patente no válida, en los dos idiomas, como en v1 (RN4, aclaración del 2026-12-13).
- **CL24** — Con la letra grande en un celular angosto, el selector de moneda y el monto no entran en una fila: el monto pasa debajo del selector, a todo el ancho, y nada se corta. Con la letra normal, nunca pasa desde 320 px (RN7, aclaración del 2026-12-13, clarify).
- **CL25** — Se cambia el idioma en una pantalla sin sesión que muestra un mensaje de error o un aviso, como "Email o contraseña incorrectos.": el mensaje pasa al idioma nuevo y lo escrito en los campos no se borra (RN3).
- **CL26** — Se crea la cuenta en español y, en "Confirmá tu email", antes de confirmar, se toca "English": cambian la pantalla y lo que recuerda ese navegador, pero la cuenta sigue en español. "Resend the link" manda el email en español y, al confirmar, Guantera pasa a español. El idioma de la cuenta se cambia después, en "Mi perfil" (RN3, RN10, aclaración del 2026-12-13, clarify).

## Requirements _(mandatory)_

### Cambios sobre v1 a v10

Todo lo de v1 a v10 se mantiene igual, salvo lo de esta tabla. Todos los textos, mensajes y ejemplos de las specs anteriores son los del español; esta versión suma su versión en inglés.

| Antes | En v11 |
| --- | --- |
| Principio 2 de la constitución (v2.0.1), "Español de Argentina": toda la interfaz, los mensajes y la libreta en español; montos en pesos con formato `$ 1.234,56`; `45.000 km`; `DD/MM/AAAA`. | Principio 2 de la versión 3.0.0, "Idiomas y mercado": español e inglés de Estados Unidos, cada uno con sus formatos, distancias guardadas en kilómetros, cada costo con su moneda y todo texto nuevo en los dos idiomas. |
| FR-019 de v4 y FR-008 de v10: todo está en español de Argentina con voseo, con exactamente los textos de cada spec. | Todo está en el idioma elegido, con exactamente los textos de "Textos de la interfaz" de esta spec en inglés, y los de v1 a v10 en español, salvo los dos de costo que cambian (FR-015). |
| RN2 de v1, RN6 y CL20 de v4: la fecha se ve y se escribe como DD/MM/AAAA, aunque el dispositivo esté en otro idioma. | En español sigue igual. En inglés, MM/DD/YYYY (RN5). El campo "Fecha" muestra siempre el formato del idioma de Guantera, no el del dispositivo; el calendario del celular lo sigue dibujando el dispositivo. |
| RN3 de v1 y v9: el kilometraje se ve como "45.000 km", de 0 a 2.000.000 km. | En español sigue igual. En inglés, en millas, de 0 a 1,242,742 mi, que es la misma distancia (RN6). Siempre se guardan kilómetros. |
| RN5 de v1: el costo es en pesos, como "$ 1.234,56", con hasta 2 decimales y hasta $ 999.999.999,99. | Cada costo tiene su moneda, ARS o USD, con los mismos límites del monto y los formatos de RN7. Los services con costo que ya existen quedan en ARS (FR-013). |
| Textos de v1: "El costo tiene que ser un monto en pesos, con hasta 2 decimales." y "El costo no puede superar $ 999.999.999,99." | "El costo tiene que ser un monto con hasta 2 decimales." y "El costo no puede superar [máximo].", con el máximo en la moneda elegida. Con ARS, el segundo dice lo mismo que en v1 (aclaración del 2026-12-13). |
| RN6 de v4: "Costo (opcional)" muestra "$" adentro del campo, a la izquierda, y "Kilometraje" muestra "km" adentro del campo, a la derecha. | El "$" fijo se reemplaza por el selector de moneda de RN7, a la izquierda del monto. "Kilometraje" muestra "km" en español y "mi" en inglés. |
| RN12 de v4: "Último" es el service más reciente del vehículo. | Sigue igual. La moneda que viene elegida al agregar un service sale de ese orden (RN7). |
| RN3 de v9: al editar un service, el kilometraje actual sube solo si la edición cambia los kilómetros del service. | Sigue igual. En inglés, si el número de millas no se tocó, los kilómetros no cambian (RN6, CL12). |
| FR-006 de v4: la tarjeta de las pantallas sin sesión lleva "Guantera", la frase, el título y el contenido de v2. | Suma, al pie, el botón para pasar al otro idioma (RN3). |
| RF5 de v6: "Mi perfil" tiene las tarjetas "Email" y "Contraseña", y después "Eliminar cuenta". | Suma la tarjeta "Idioma" después de "Contraseña" y antes de "Eliminar cuenta" (RN3). El menú de la cuenta no cambia. |
| RN4 de v7: lista de íconos de Lucide. | Suma `languages`, en el botón para cambiar de idioma de las pantallas sin sesión. |
| Emails de v2 y v6: en español. | Van en el idioma de la cuenta, aunque se pidan desde una pantalla en el otro idioma (RN10). |
| RN7 de v1, contrato de la libreta y RN6 de v9: la libreta, en español, con los costos en pesos. | Se descarga en el idioma que se está usando, con sus formatos, su unidad y cada costo en su moneda. En español se ve como en v10, salvo los costos en dólares (RN11). |
| Lector de pantalla: lee todo con la pronunciación del español. | Lee con la del idioma elegido, y los nombres de los idiomas con la de su propio idioma (RN12). |
| Fuera de alcance de v6: "Preferencias: idioma, tema o notificaciones". De v1: "Otros idiomas o monedas". De v9: "Millas u otras unidades". | Entran el idioma, el inglés de Estados Unidos, el dólar estadounidense y las millas, en lo que dice esta versión. Lo demás sigue afuera ("Fuera de alcance"). |
| Verificaciones pendientes de v10: T039–T112 de su `tasks.md` y dos decisiones del dueño. | Pasan a esta versión (Assumptions). |

### Functional Requirements

**Idiomas**

- **FR-001** _(RF1)_: Guantera debe estar completa en dos idiomas: español de Argentina e inglés de Estados Unidos (RN1).
- **FR-002** _(RF2)_: Cada pantalla, ventana, confirmación, aviso y globo debe mostrarse entero en un solo idioma, sin textos mezclados, salvo lo que no se traduce (RN4).
- **FR-003** _(RF3)_: Las fechas, los números y las distancias deben verse y escribirse con los formatos y la unidad del idioma elegido (RN5, RN6).

**Elegir el idioma**

- **FR-004** _(RF4)_: En la primera visita, el idioma debe elegirse según el idioma del navegador (RN2).
- **FR-005** _(RF5)_: Las pantallas sin sesión deben tener, al pie de su tarjeta, un botón para pasar al otro idioma (RN3).
- **FR-006** _(RF6)_: "Mi perfil" debe tener la tarjeta "Idioma", para elegir el idioma de la cuenta (RN3).
- **FR-007** _(RF7)_: El idioma de la cuenta debe valer en todos los dispositivos donde se inicie sesión (RN2).
- **FR-008**: Cada navegador debe recordar el último idioma que se vio en él, elegido a mano o tomado de la cuenta, y usarlo sin sesión (RN2, aclaración del 2026-12-13).
- **FR-009**: Al crear una cuenta, el idioma que se está usando debe quedar guardado como idioma de la cuenta. Las cuentas que ya existen quedan en español (RN2, CA6).

**Moneda**

- **FR-010** _(RF8)_: Al cargar o editar un service se debe poder elegir la moneda del costo: peso argentino (ARS) o dólar estadounidense (USD) (RN7).
- **FR-011** _(RF9)_: Cada costo debe mostrarse en su moneda, en la lista, en la libreta y en todos lados, sin convertirlo a otra moneda (RN7).

**Emails y libreta**

- **FR-012** _(RF10, RF11)_: Los emails deben enviarse en el idioma de la cuenta (RN10), y la libreta debe descargarse en el idioma que se está usando, con sus formatos y su unidad (RN11).

**Datos**

- **FR-013**: La moneda debe guardarse solo junto con un costo. Los services con costo que ya existen quedan en ARS, y los que no tienen costo quedan sin moneda (RN7, aclaración del 2026-12-13).
- **FR-014**: Las distancias deben guardarse siempre en kilómetros. Si en inglés no se cambió el número de millas que trae un campo, los kilómetros guardados no deben cambiar (RN6, aclaración del 2026-12-13).

**Dispositivos y accesibilidad**

- **FR-015**: Todo lo de esta spec debe cumplir FR-019 de v4 en los dos idiomas:
  - se usa completo desde un celular de 320 px;
  - está en el idioma elegido, con exactamente los textos de esta spec;
  - cumple WCAG 2.2 nivel AA, también con teclado, TalkBack, VoiceOver, el modo de alto contraste de Windows y la letra agrandada al 200 %.

### Reglas de negocio

#### RN1. Idiomas

| Idioma | Cómo se nombra en pantalla | Rol |
| --- | --- | --- |
| Español de Argentina | "Español (Argentina)" | Original y predeterminado |
| Inglés de Estados Unidos | "English (United States)" | Segundo idioma |

- Cada idioma se nombra en su propio idioma, nunca traducido, para que quien no entiende el idioma actual lo encuentre.
- No se usan banderas para elegir el idioma, porque las banderas representan países, no idiomas.

#### RN2. Qué idioma se ve

- **Primera visita, sin sesión**: si el idioma del navegador es inglés, en cualquiera de sus variantes, se ve en inglés. Con cualquier otro idioma, en español. Cuenta el primer idioma de la lista de preferencias del navegador (CL17).
- **Sin sesión, después**: se ve el último idioma que se vio en ese navegador, elegido a mano con el botón de RN3 o tomado de la cuenta al iniciar sesión (aclaración del 2026-12-13).
- **Al crear una cuenta**: el idioma que se está usando queda guardado como idioma de la cuenta.
- **Al iniciar sesión**: se pasa al idioma de la cuenta, en cualquier dispositivo, y ese navegador lo recuerda.
- **Con la sesión iniciada**: siempre se ve el idioma de la cuenta (CL19).
- **Al salir**: al cerrar sesión, al eliminar la cuenta o si la sesión se cierra sola, el idioma no cambia. La pantalla sin sesión sigue en el idioma que se estaba viendo, y ese navegador lo recuerda (CL11, aclaración del 2026-12-13).
- **Ejemplo**: Ann crea su cuenta con el navegador en inglés, así que su cuenta queda en inglés. Después entra desde una computadora prestada con el navegador en español: la pantalla de iniciar sesión se ve en español y, al entrar, Guantera pasa a inglés. Al cerrar sesión, la computadora sigue en inglés, y su dueño puede volver con "Español".

#### RN3. Cambiar el idioma

- **Sin sesión**:
  - Al pie de la tarjeta de las pantallas sin sesión (FR-006 de v4), debajo de todo su contenido, hay un botón de texto con el ícono `languages` y el nombre del otro idioma: "English" cuando se ve en español y "Español" cuando se ve en inglés.
  - Al tocarlo, la pantalla cambia de idioma al instante, sin consultar el server. Lo escrito en los campos no se borra, y los mensajes y avisos que se ven pasan al idioma nuevo (CL25).
  - Cambia solo la pantalla y lo que recuerda ese navegador, nunca el idioma de una cuenta, tampoco el de una recién creada que todavía no se confirmó (CL26, aclaración del 2026-12-13, clarify).
  - Va en todas las pantallas que usan esa tarjeta sin sesión: iniciar sesión, crear cuenta, recuperar la contraseña, crear una contraseña nueva, "Confirmá tu email" y las de los enlaces de los emails. Con la sesión iniciada, esas pantallas no lo muestran.
- **Con sesión**: en "Mi perfil", la tarjeta "Idioma" muestra las dos opciones de RN1 dentro de la tarjeta, una debajo de la otra, en el orden de RN1, con la del idioma de la cuenta marcada. Es una elección de una sola opción, y el lector de pantalla anuncia el grupo como "Idioma" o "Language" (aclaración del 2026-12-13, clarify).
  - Al tocar la otra, se guarda en la cuenta, sin botón "Guardar", sin ventana y sin dirección propia. Mientras se guarda, las opciones no se pueden cambiar.
  - Al guardarse, toda la aplicación cambia de idioma al instante, sin cerrar la sesión, y aparece el aviso en el idioma nuevo: "Idioma actualizado." o "Language updated.". Ese navegador lo recuerda (RN2).
  - Si no se puede guardar, aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo." en la tarjeta, en el idioma que se estaba viendo, y la opción elegida vuelve a ser la de antes (CL18).
- El menú de la cuenta (RN3 de v6) no cambia: no tiene selector de idioma.

#### RN4. Qué se traduce y qué no

- **Se traduce**:
  - todo texto que se lee en pantalla: títulos, botones, etiquetas, pistas, mensajes de error, avisos, estados vacíos y confirmaciones;
  - los mensajes que vienen del server;
  - los textos que anuncia el lector de pantalla y los globos;
  - el título de la pestaña del navegador, si alguna vez tiene algo más que el nombre: en v11 dice solo "Guantera" (aclaración del 2026-12-13, clarify);
  - los emails y la libreta.
- **No se traduce**:
  - lo que escribe el dueño, como "Qué se hizo";
  - el nombre "Guantera";
  - las patentes y sus formatos: Guantera sigue aceptando solo patentes argentinas, en los dos idiomas (CL23, aclaración del 2026-12-13);
  - las direcciones, que son las mismas de RN3 de v8 en los dos idiomas.
- La búsqueda de services busca en el texto del dueño, sin importar el idioma de la pantalla, como en v5.

#### RN5. Formatos de fecha y números

| Dato | Español (Argentina) | English (United States) |
| --- | --- | --- |
| Fecha | 15/03/2026 | 03/15/2026 |
| Números y contadores | 45.000 · 1.000 | 45,000 · 1,000 |
| Decimales | 85.000,50 | 85,000.50 |

- En la computadora, la fecha se escribe en el formato del idioma: DD/MM/AAAA en español y MM/DD/YYYY en inglés. En el celular y la tablet se elige en el calendario del dispositivo, como en v4, y el campo la muestra en el formato del idioma de Guantera.
- Al escribir números se acepta el formato del idioma, con o sin separador de miles: "45000" o "45.000" en español; "45000" o "45,000" en inglés. El separador de miles del otro idioma es, en cada uno, el de los decimales (CL21).
- Las reglas de RN2 y RN5 de v1 (fecha desde el 01/01/1900 y no posterior a hoy; costo con hasta 2 decimales) valen igual en los dos idiomas.

#### RN6. Distancias: kilómetros y millas

- En español, todas las distancias se ven y se escriben en kilómetros ("km"). En inglés, en millas ("mi"). Esto vale para el kilometraje de los services, el kilometraje actual, el último service, las tarjetas de "Mis vehículos", los nombres que anuncia el lector de pantalla, las confirmaciones y la libreta.
- Guantera guarda siempre los kilómetros. Las millas son la misma distancia mostrada en otra unidad: 1 milla = 1,609344 km.
- **Al mostrar en inglés**: se convierte a millas y se redondea al número entero más cercano. Si queda justo en el medio, hacia arriba (CL22).
- **Al escribir en inglés**: el valor en millas se convierte a kilómetros, redondeado al entero más cercano.
  - Así, cualquier número de millas que se escribe vuelve exacto al mostrarse. Por ejemplo, 30,000 mi se guarda como 48.280 km, y en inglés se sigue viendo 30,000 mi.
  - Si el número de millas que trae un campo no se cambió, por ejemplo al editar solo "Work done" o al guardar "Update mileage" con el mismo número, los kilómetros guardados no cambian (CL12, CL13, aclaración del 2026-12-13).
- **Límites**: en español, de 0 a 2.000.000 km, como en RN3 de v1. En inglés, de 0 a 1,242,742 mi, que es la misma distancia.
- **Ejemplos**:

| Guardado | En español | En inglés |
| --- | --- | --- |
| 45.000 km | 45.000 km | 27,962 mi |
| 52.300 km | 52.300 km | 32,498 mi |
| 72.420 km | 72.420 km | 45,000 mi |
| 48.280 km (se escribió 30,000 mi) | 48.280 km | 30,000 mi |
| 2.000.000 km | 2.000.000 km | 1,242,742 mi |

- La comparación de RN3 de v9 (el kilometraje actual sube si el del service es mayor) se hace con los kilómetros guardados, así que da igual en los dos idiomas.
- En inglés, la pista del kilometraje actual dice "What your dashboard shows today, in miles.". En español sigue "Lo que marca hoy el tablero.".

#### RN7. Moneda de cada service

- Monedas disponibles: peso argentino (ARS) y dólar estadounidense (USD). Cada moneda se identifica por su código internacional, así una spec futura puede sumar otras.
- **En el formulario del service** ("Agregar service" y "Editar service"):
  - Debajo de la etiqueta "Costo (opcional)" van el selector de moneda y, a su derecha, el campo del monto, en la misma fila. El selector tiene el ancho de su código y el monto ocupa el resto.
  - Con la letra normal van en una fila desde 320 px. Solo si con la letra grande no entran, el monto pasa debajo del selector, a todo el ancho, y el selector sigue del ancho de su código (CL24, aclaración del 2026-12-13, clarify).
  - El selector muestra el código: "ARS" o "USD". Al abrirlo, cada opción muestra el código y el nombre: "ARS — Peso argentino" y "USD — Dólar estadounidense" en español; "ARS — Argentine peso" y "USD — US dollar" en inglés.
  - El lector de pantalla anuncia el selector como "Moneda" o "Currency", y el campo del monto como "Costo (opcional)" o "Cost (optional)".
- **Moneda que viene elegida**:
  - Al agregar un service: la del service más reciente del vehículo, en el orden de "Último" (RN12 de v4), que tenga costo. Si ninguno tiene costo, o el vehículo no tiene services, ARS en español y USD en inglés (CL14, aclaración del 2026-12-13).
  - Al editar un service con costo: la suya. Sin costo, la que vendría elegida al agregar uno (CL15).
- **Moneda guardada**: se guarda con el costo de cada service. Si el costo queda vacío, el service queda sin costo y sin moneda, y la moneda no se muestra en ningún lado (CL6, aclaración del 2026-12-13).
- **Cómo se muestra el costo**:

| Moneda | Español (Argentina) | English (United States) |
| --- | --- | --- |
| ARS | $ 85.000,50 | ARS 85,000.50 |
| USD | US$ 120,00 | $120.00 |
| Sin costo | — | — |

- Nunca se convierte un monto de una moneda a otra, y no hay totales que mezclen monedas. Cambiar la moneda de un service no cambia su monto (CL5).
- Los límites del monto de RN5 de v1 valen para las dos monedas. El mensaje del máximo lo muestra en la moneda elegida y con los formatos del idioma: "$ 999.999.999,99" o "US$ 999.999.999,99" en español; "ARS 999,999,999.99" o "$999,999,999.99" en inglés (CL16, aclaración del 2026-12-13).

#### RN8. Glosario

Estos términos se traducen siempre igual:

| Español | English |
| --- | --- |
| Mis vehículos | My vehicles |
| Vehículo | Vehicle |
| Patente | License plate (o "Plate" en botones y avisos cortos) |
| Service | Service |
| Agregar service | Add service |
| Qué se hizo | Work done |
| Fecha | Date |
| Kilometraje (de un service) | Mileage |
| Kilometraje actual | Current mileage |
| Actualizar kilometraje / Kilometraje | Update mileage / Mileage |
| Costo (opcional) | Cost (optional) |
| Moneda | Currency |
| Libreta de services | Service log |
| Descargar libreta / Libreta | Download service log / Log |
| Corregir patente | Edit plate |
| Eliminar vehículo | Delete vehicle |
| Más acciones | More actions |
| Mi perfil | My profile |
| Cerrar sesión | Log out |
| Iniciar sesión | Log in |
| Crear cuenta | Sign up |
| Me olvidé la contraseña | Forgot password? |
| Idioma | Language |
| Último | Last |
| Mostrando X de Y services | Showing X of Y services |
| Página X de Y | Page X of Y |
| Todos los años | All years |
| Tu libreta de services, siempre a mano. | Your service log, always at hand. |

#### RN9. Tono del inglés

- Inglés de Estados Unidos, con la ortografía de Estados Unidos.
- Mismo tono que el español: directo, cercano y de "you", con contracciones ("can't", "isn't").
- Los botones y los títulos solo llevan mayúscula en la primera palabra y en los nombres propios: "Add service", no "Add Service".
- Ejemplos:
  - "No encontramos lo que buscás." → "We couldn't find what you're looking for."
  - "Service guardado." → "Service saved."
  - "El kilometraje tiene que ser un número entero, sin decimales." → "Mileage must be a whole number, with no decimals."
  - "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC." → "That plate isn't valid. Valid examples: AB 123 CD, ABC 123, A 123 BCD, 123 ABC."

#### RN10. Emails

- Todos los emails van en el idioma de la cuenta en el momento de enviarlos, aunque se pidan desde una pantalla en el otro idioma.
- El email para confirmar una cuenta nueva va en el idioma con que se creó (FR-009), y su reenvío también, aunque después se haya cambiado el idioma de la pantalla (CL26).
- Si se cambia el idioma de la cuenta, los emails que ya se enviaron quedan como estaban (CL8).
- Asuntos y textos: los de "Textos de la interfaz". Por ejemplo, "Recuperá tu contraseña de Guantera" → "Reset your Guantera password", y "Confirmá tu nuevo email de Guantera" → "Confirm your new Guantera email".

#### RN11. Libreta

- Se descarga en el idioma que se está usando, con los formatos de RN5, la unidad de RN6 y cada costo en su moneda (RN7).
- Lo que escribió el dueño se ve tal cual, en cualquier idioma (CL7).
- El nombre del archivo no cambia: guantera-AB123CD.pdf.
- Fuera de los textos, los formatos y la moneda, la libreta es igual a la de v10: portada, una hoja por service, tamaños y tipografías.
- En español se ve como en v10, salvo los costos en dólares, que dicen "US$".
- Ejemplos en inglés:
  - "Libreta de services" → "Service log".
  - "Descargada el 15/03/2026" → "Downloaded on 03/15/2026".
  - "3 services registrados" → "3 services recorded".
  - "Kilometraje actual: 52.300 km, al 08/12/2026" → "Current mileage: 32,498 mi as of 12/08/2026".
  - "Service N.º 1" → "Service #1".
  - "Página 1 de 4" → "Page 1 of 4".

#### RN12. Accesibilidad

- El lector de pantalla lee cada pantalla con la pronunciación del idioma elegido.
- Los nombres de los idiomas de RN1, y el botón "English" o "Español" de RN3, se leen con la pronunciación de su propio idioma.
- Lo que escribió el dueño y las patentes se leen con la pronunciación del idioma de la pantalla.

#### RN13. Rendimiento

- Cambiar de idioma tarda menos de 1 segundo: al instante sin sesión, y desde que se elige la opción hasta el aviso en "Mi perfil".
- Los tiempos de v2 a v10 no cambian en ninguno de los dos idiomas.
- La prueba de 1.000 dueños (RN8 de v2, con los cambios de v3, v5, v6 y v9) suma lo de v11: la mitad de las cuentas está en inglés, una parte de los services se carga en USD y cada dueño cambia el idioma una vez en "Mi perfil" (aclaración del 2026-12-13, clarify).

### Textos de la interfaz

Siguen vigentes todos los textos en español de v1 a v10, salvo los dos de costo que cambian (aclaración del 2026-12-13). Esta sección suma los textos nuevos de v11 y la versión en inglés de todos los demás, que se copian tal cual. Entre corchetes van los datos que se completan: [fecha], [km], [patente], [email], [n]. En inglés, [fecha] es MM/DD/YYYY, [km] es la distancia en millas, como "27,962 mi", y los números llevan coma de miles.

#### Textos nuevos de v11

| Situación | Español | English |
| --- | --- | --- |
| Botón para pasar al otro idioma, sin sesión | English | Español |
| Título de la tarjeta de "Mi perfil" | Idioma | Language |
| Opciones de la tarjeta "Idioma", iguales en los dos idiomas | Español (Argentina); English (United States) | Español (Argentina); English (United States) |
| Aviso al cambiar el idioma | Idioma actualizado. | Language updated. |
| Selector de moneda: nombre que anuncia el lector de pantalla | Moneda | Currency |
| Selector de moneda: lo que muestra cerrado | ARS; USD | ARS; USD |
| Selector de moneda: opciones | ARS — Peso argentino; USD — Dólar estadounidense | ARS — Argentine peso; USD — US dollar |
| Costo con formato incorrecto (cambia en español) | El costo tiene que ser un monto con hasta 2 decimales. | Cost must be an amount with up to 2 decimals. |
| Costo mayor al máximo (cambia en español) | El costo no puede superar [máximo]. Con ARS: $ 999.999.999,99. Con USD: US$ 999.999.999,99. | Cost can't be more than [máximo]. With ARS: ARS 999,999,999.99. With USD: $999,999,999.99. |

#### Mensajes de los campos

| Español | English |
| --- | --- |
| La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC. | That plate isn't valid. Valid examples: AB 123 CD, ABC 123, A 123 BCD, 123 ABC. |
| Ingresá la fecha del service. | Enter the service date. |
| La fecha no es válida. Usá el formato DD/MM/AAAA. | That date isn't valid. Use the MM/DD/YYYY format. |
| La fecha no puede ser posterior a hoy. | The date can't be later than today. |
| Ingresá el kilometraje. | Enter the mileage. |
| El kilometraje tiene que ser un número entero, sin decimales. | Mileage must be a whole number, with no decimals. |
| El kilometraje no puede superar los 2.000.000 km. | Mileage can't be more than 1,242,742 mi. |
| Ingresá qué se hizo. | Enter the work done. |
| Máximo 500 caracteres. | 500 characters max. |
| Máximo 20 renglones. | 20 lines max. |
| Sacá los emojis o símbolos especiales: no se pueden poner en la libreta. | Remove emojis and special symbols: they can't go in the service log. |
| Ingresá tu email. | Enter your email. |
| El email no es válido. | That email isn't valid. |
| Ya existe una cuenta con ese email. | There's already an account with that email. |
| Ingresá tu contraseña. | Enter your password. |
| La contraseña tiene que tener al menos 8 caracteres. | Your password must be at least 8 characters. |
| La contraseña puede tener hasta 64 caracteres. | Your password can be up to 64 characters. |
| Email o contraseña incorrectos. | Incorrect email or password. |
| La contraseña es incorrecta. | That password is incorrect. |
| Ese ya es tu email. | That's already your email. |
| La contraseña nueva tiene que ser distinta de la actual. | Your new password must be different from your current one. |

#### Avisos y mensajes

| Español | English |
| --- | --- |
| Demasiados intentos. Probá de nuevo en 15 minutos. | Too many attempts. Try again in 15 minutes. |
| Si existe una cuenta con ese email, te enviamos un enlace para crear una contraseña nueva. | If there's an account with that email, we sent you a link to create a new password. |
| Listo. Ya podés entrar con tu contraseña nueva. | Done. You can now log in with your new password. |
| Tu sesión se cerró. Iniciá sesión de nuevo. | Your session ended. Log in again. |
| Tu cuenta fue eliminada. | Your account was deleted. |
| Este service fue eliminado desde otro dispositivo. | This service was deleted from another device. |
| Este vehículo fue eliminado desde otro dispositivo. | This vehicle was deleted from another device. |
| Llegaste al máximo de 20 vehículos. | You've reached the limit of 20 vehicles. |
| Ya tenés un vehículo con esa patente. | You already have a vehicle with that plate. |
| No se pudo guardar. Revisá tu conexión e intentá de nuevo. | Couldn't save. Check your connection and try again. |
| No se pudo descargar la libreta. Revisá tu conexión e intentá de nuevo. | Couldn't download the service log. Check your connection and try again. |
| No encontramos lo que buscás. | We couldn't find what you're looking for. |
| Puede que se haya eliminado. | It may have been deleted. |
| Esperá unos minutos para pedir otro enlace. | Wait a few minutes before requesting another link. |
| Vehículo agregado. | Vehicle added. |
| Patente corregida. | Plate updated. |
| Vehículo eliminado. | Vehicle deleted. |
| Service guardado. | Service saved. |
| Service actualizado. | Service updated. |
| Service eliminado. | Service deleted. |
| Contraseña actualizada. | Password updated. |
| Kilometraje actualizado. | Mileage updated. |
| No se pudo cargar. | Couldn't load. |
| Revisá tu conexión. | Check your connection. |

#### Mientras se procesa

| Español | English |
| --- | --- |
| Guardando… | Saving… |
| Entrando… | Logging in… |
| Creando cuenta… | Signing up… |
| Enviando… | Sending… |
| Eliminando… | Deleting… |
| Cargando… | Loading… |
| Preparando libreta… | Preparing service log… |
| Preparando… (celular) | Preparing… |

#### Pantallas sin sesión

| Español | English |
| --- | --- |
| Tu libreta de services, siempre a mano. | Your service log, always at hand. |
| Iniciá sesión (título) | Log in |
| Creá tu cuenta | Create your account |
| Confirmá tu email | Confirm your email |
| Recuperá tu contraseña | Reset your password |
| Creá una contraseña nueva | Create a new password |
| Email | Email |
| Contraseña | Password |
| Contraseña nueva | New password |
| Entre 8 y 64 caracteres. | Between 8 and 64 characters. |
| Entrar | Log in |
| Crear cuenta | Sign up |
| Enviar enlace | Send link |
| Reenviar el enlace | Resend the link |
| Iniciar sesión (botón) | Log in |
| Crear una cuenta | Create an account |
| Me olvidé la contraseña | Forgot password? |
| Ya tengo cuenta | I already have an account |
| Volver a iniciar sesión | Back to log in |
| Guardar contraseña | Save password |
| Usamos tu email solo para tu cuenta y para mandarte los enlaces de Guantera. Podés eliminar tu cuenta cuando quieras. | We only use your email for your account and to send you Guantera links. You can delete your account whenever you want. |
| Te enviamos un enlace a [email]. Tocalo para entrar a Guantera. Si no lo ves, revisá el correo no deseado. | We sent a link to [email]. Tap it to get into Guantera. If you don't see it, check your spam folder. |
| Todavía no confirmaste tu email. Revisá el enlace que te mandamos a [email] o pedí uno nuevo. | You haven't confirmed your email yet. Check the link we sent to [email] or request a new one. |
| Te enviamos un enlace nuevo a [email]. | We sent a new link to [email]. |
| Este enlace ya no sirve | This link no longer works |
| Venció o ya se usó. Pedí uno nuevo para crear tu contraseña. | It expired or was already used. Request a new one to create your password. |
| Venció o ya se usó. Iniciá sesión para pedir uno nuevo. | It expired or was already used. Log in to request a new one. |
| Venció o ya se usó. Pedí el cambio de nuevo desde Mi perfil. | It expired or was already used. Request the change again from My profile. |
| Pedir un enlace nuevo | Request a new link |
| Email actualizado | Email updated |
| Desde ahora entrás con [email]. | From now on, you log in with [email]. |
| No se pudo cambiar el email | Couldn't change your email |
| Ese email ya lo usa otra cuenta. | Another account already uses that email. |
| Continuar | Continue |
| Reintentar | Try again |

#### Encabezado, menú de la cuenta y "Mi perfil"

| Español | English |
| --- | --- |
| Guantera | Guantera |
| Menú de la cuenta (botón y globo) | Account menu |
| Mi perfil (opción del menú y título) | My profile |
| Cerrar sesión | Log out |
| Email (tarjeta) | Email |
| Contraseña (tarjeta) | Password |
| Cambiar email | Change email |
| Cambiar contraseña | Change password |
| Email nuevo | New email |
| Contraseña actual | Current password |
| Te enviamos un enlace a [email] para confirmar el cambio. | We sent a link to [email] to confirm the change. |
| Eliminar cuenta | Delete account |
| Eliminar tu cuenta | Delete your account |
| Se borran tu email, tus vehículos y todos sus services. | Your email, your vehicles and all their services will be deleted. |
| Si querés una copia, descargá la libreta de cada vehículo antes. | If you want a copy, download each vehicle's service log first. |
| Mostrar contraseña | Show password |
| Ocultar contraseña | Hide password |
| Cerrar (X de las ventanas) | Close |

#### "Mis vehículos" y el vehículo

| Español | English |
| --- | --- |
| Mis vehículos (título y enlace para volver) | My vehicles |
| Ir a Mis vehículos | Go to My vehicles |
| Agregar vehículo | Add vehicle |
| Patente | License plate |
| Ej.: AB 123 CD | E.g., AB 123 CD |
| Todavía no agregaste ningún vehículo. | You haven't added any vehicles yet. |
| Agregá la patente para empezar tu libreta. | Add the license plate to start your service log. |
| Sin services | No services |
| 1 service | 1 service |
| [n] services | [n] services |
| Último: [fecha] · [km] | Last: [fecha] · [km] |
| Kilometraje actual | Current mileage |
| Kilometraje actual: (lo que anuncia el lector de pantalla antes del valor) | Current mileage: |
| Sin cargar | Not set |
| Actualizado el [fecha] | Updated on [fecha] |
| Agregar service | Add service |
| Actualizar kilometraje | Update mileage |
| Kilometraje (botón en el celular) | Mileage |
| Descargar libreta | Download service log |
| Libreta (botón en el celular) | Log |
| Más acciones (globo) | More actions |
| Más acciones para [patente] | More actions for [patente] |
| Corregir patente | Edit plate |
| Eliminar vehículo | Delete vehicle |
| ¿Eliminar [patente]? | Delete [patente]? |
| No se puede deshacer. | This can't be undone. |
| También se borra su service. No se puede deshacer. Si querés una copia, descargá la libreta antes. | Its service will be deleted too. This can't be undone. If you want a copy, download the service log first. |
| También se borran sus [n] services. No se puede deshacer. Si querés una copia, descargá la libreta antes. | Its [n] services will be deleted too. This can't be undone. If you want a copy, download the service log first. |
| Lo que marca hoy el tablero. | What your dashboard shows today, in miles. |
| km (adentro del campo) | mi |

#### Lista de services, búsqueda y paginador

| Español | English |
| --- | --- |
| Buscar en los services | Search services |
| Año | Year |
| Todos los años | All years |
| Limpiar filtros | Clear filters |
| Mostrando 1 de 1 service | Showing 1 of 1 service |
| Mostrando [n] de [n] services | Showing [n] of [n] services |
| Todavía no cargaste ningún service. | You haven't added any services yet. |
| Cargá el primero con el ticket del taller. | Add the first one using the shop receipt. |
| No hay services que coincidan. | No services match. |
| Probá con otra palabra o con otro año. | Try a different word or year. |
| Editar service del [fecha] a [km] | Edit service from [fecha] at [km] |
| Eliminar service del [fecha] a [km] | Delete service from [fecha] at [km] |
| Anterior | Previous |
| Siguiente | Next |
| Página anterior | Previous page |
| Página siguiente | Next page |
| Página [n] de [n] | Page [n] of [n] |

#### Ventana del service

| Español | English |
| --- | --- |
| Agregar service (título) | Add service |
| Editar service | Edit service |
| Fecha | Date |
| DD/MM/AAAA | MM/DD/YYYY |
| Kilometraje | Mileage |
| Qué se hizo | Work done |
| Hasta 500 caracteres. | Up to 500 characters. |
| Costo (opcional) | Cost (optional) |
| Guardar | Save |
| Cancelar | Cancel |
| Eliminar | Delete |
| ¿Eliminar este service? | Delete this service? |
| [fecha] · [km]. No se puede deshacer. | [fecha] · [km]. This can't be undone. |

#### Libreta

| Español | English |
| --- | --- |
| Guantera | Guantera |
| Libreta de services | Service log |
| Kilometraje actual: [km], al [fecha] | Current mileage: [km] as of [fecha] |
| Descargada el [fecha] | Downloaded on [fecha] |
| 1 service registrado | 1 service recorded |
| [n] services registrados | [n] services recorded |
| Service N.º [n] | Service #[n] |
| Fecha | Date |
| Kilometraje | Mileage |
| Qué se hizo | Work done |
| Costo | Cost |
| — (sin costo) | — |
| Página [n] de [n] | Page [n] of [n] |

#### Emails

En los emails, [enlace] es el enlace de cada uno.

| Email | Español | English |
| --- | --- | --- |
| Confirmar la cuenta: asunto | Confirmá tu email de Guantera | Confirm your Guantera email |
| Confirmar la cuenta: texto | Hola. Tocá este enlace para confirmar tu email y entrar a Guantera: [enlace] El enlace sirve una sola vez y vence en 24 horas. Si no creaste una cuenta en Guantera, ignorá este email. | Hi. Tap this link to confirm your email and get into Guantera: [enlace] The link works only once and expires in 24 hours. If you didn't create a Guantera account, ignore this email. |
| Recuperar la contraseña: asunto | Recuperá tu contraseña de Guantera | Reset your Guantera password |
| Recuperar la contraseña: texto | Hola. Tocá este enlace para crear una contraseña nueva: [enlace] El enlace sirve una sola vez y vence en 1 hora. Si no pediste una contraseña nueva, ignorá este email: tu contraseña sigue igual. | Hi. Tap this link to create a new password: [enlace] The link works only once and expires in 1 hour. If you didn't ask for a new password, ignore this email: your password stays the same. |
| Cambiar el email: asunto | Confirmá tu nuevo email de Guantera | Confirm your new Guantera email |
| Cambiar el email: texto | Hola. Tocá este enlace para confirmar tu nuevo email de Guantera: [enlace] El enlace sirve una sola vez y vence en 24 horas. Si no pediste este cambio, ignorá este email. | Hi. Tap this link to confirm your new Guantera email: [enlace] The link works only once and expires in 24 hours. If you didn't ask for this change, ignore this email. |

Los emails conservan los renglones de v2 y v6: el enlace va solo en su renglón, con un renglón vacío antes y después.

### Key Entities

- **Cuenta**: suma su idioma, español de Argentina o inglés de Estados Unidos. Se guarda al crearla, con el idioma que se estaba usando, y se cambia en "Mi perfil". Las cuentas que ya existen quedan en español.
- **Service**: su costo, si lo tiene, suma su moneda, ARS o USD. Sin costo, no tiene moneda. Su kilometraje se sigue guardando en kilómetros. Los services con costo que ya existen quedan en ARS.
- **Vehículo**: su kilometraje actual se sigue guardando en kilómetros (v9).
- **Idioma recordado en el navegador**: el último idioma que se vio en ese navegador, elegido a mano o tomado de la cuenta. Vale solo sin sesión, queda solo en ese navegador y no es un dato de la cuenta.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Con el navegador en inglés, el 100 % de las primeras visitas muestra Guantera en inglés sin tocar nada; con el navegador en cualquier otro idioma, el 100 % la muestra en español. _(CA1, CL1, CL2)_
- **SC-002**: En inglés, el recorrido completo de Guantera (todas las pantallas, ventanas, confirmaciones, avisos, globos, estados vacíos, nombres que anuncia el lector de pantalla, emails y libreta) muestra cero textos en español, salvo lo que escribió el dueño y "Guantera". _(CA8, CA16, CA17, CA25, CA26)_
- **SC-003**: Toda distancia escrita en millas se ve exactamente igual al volver a mostrarla, y pasar de un idioma al otro o guardar sin tocar el número no cambia ningún kilómetro guardado. _(CA10, CL12, CL13)_
- **SC-004**: Cambiar de idioma tarda menos de 1 segundo, sin sesión y en "Mi perfil", y el idioma elegido en la cuenta se ve en cualquier otro dispositivo al iniciar sesión o actualizar la pantalla. _(CA3, CA4, CA5, CA28)_
- **SC-005**: Cada costo se ve en su moneda en la lista, en la ventana y en la libreta, con cero conversiones entre monedas, y el 100 % de los services cargados antes de v11 muestra su costo en pesos. _(CA18–CA24)_
- **SC-006**: El 100 % de los emails llega en el idioma de la cuenta, sin importar el idioma de la pantalla desde la que se pidió. _(CA25)_
- **SC-007**: La libreta en inglés tiene todos sus textos en inglés, sus fechas MM/DD/YYYY, sus distancias en millas y cada costo en su moneda; la libreta en español es igual a la de v10, salvo los costos en dólares. _(CA26, CA27)_
- **SC-008**: En un celular de 320 px con la letra al 200 %, en los dos idiomas, ningún texto queda cortado ni superpuesto, incluida la fila de moneda y monto, y nada se desplaza de costado. _(CA15)_
- **SC-009**: Los tiempos de v2 a v10 no cambian en ninguno de los dos idiomas, también en la prueba de 1.000 dueños con la mitad de las cuentas en inglés, services en USD y un cambio de idioma por dueño, y en español todos los criterios de v1 a v10 que siguen vigentes se cumplen. _(CA29, RN13)_
- **SC-010**: Los criterios CA1–CA29 de esta spec se cumplen al usar la aplicación como lo haría el dueño, desde un celular y desde una computadora.

## Assumptions

- Siguen valiendo los supuestos de v1 a v10:
  - los navegadores;
  - el celular de referencia, con datos móviles 4G;
  - la conexión a internet, necesaria para usar Guantera;
  - quien recibe la libreta;
  - el servicio de envío de emails;
  - el sistema visual de v4, con los cambios de v5 a v10.
- **Datos** (principio 5 de la constitución): v11 suma solo el idioma de cada cuenta y la moneda de cada costo. El idioma recordado sin sesión queda en ese navegador y no sale de él.
- **Patentes**: Guantera sigue aceptando solo patentes argentinas. El dueño que habla inglés tiene un vehículo patentado en Argentina (aclaración del 2026-12-13).
- **Textos en inglés**: los escribió el agente con el glosario (RN8) y el tono (RN9), a partir de los textos en español de v1 a v10. El dueño los revisa antes del plan, y lo que corrija reemplaza a lo de la tabla (aclaración del 2026-12-13).
- **Idioma del navegador**: cuenta el primer idioma de su lista de preferencias (CL17). Inglés es cualquier variante ("en", "en-US", "en-GB" y las demás).
- **Título de la pestaña**: sigue siendo solo "Guantera", el nombre, que no se traduce, en todas las pantallas, así que CA16 se cumple con el mismo título en los dos idiomas. Si una spec futura le suma otro texto, va en el idioma elegido (aclaración del 2026-12-13, clarify). Títulos por pantalla quedan fuera de alcance.
- **Calendario del celular**: lo dibuja el dispositivo en su propio idioma, como en CL20 de v4. El campo "Fecha" muestra la fecha elegida en el formato del idioma de Guantera.
- **Números**: se leen como en v1, con los separadores del idioma. Igual que hoy en español, en el costo vale cualquiera de los dos separadores como decimal cuando no se confunde con el de miles: "85000,50" y "85000.50" valen en los dos idiomas.
- **Tarjeta "Idioma"**: las dos opciones van dentro de la tarjeta y se guardan al tocarlas (aclaración del 2026-12-13, clarify). No llevan íconos, como los demás datos (RN4 de v7), ni banderas (RN1).
- **Fila de moneda y monto**: con la letra grande, si no entran en una fila, el monto pasa debajo del selector (CL24, aclaración del 2026-12-13, clarify).
- **Registro de actividad**: cambiar el idioma no suma eventos, porque no toca el acceso a la cuenta (v2, v6).
- **Direcciones**: no cambian. RN3 y RN4 de v8 siguen igual en los dos idiomas, y los enlaces de los emails son los mismos.
- **Mensajes del server**: el server sigue respondiendo códigos, y el texto lo elige Guantera en el idioma que se ve (v2). Los emails son los únicos textos que arma el server, en el idioma de la cuenta.
- **Pendientes de v10**: pasan a esta versión, y las tareas de esta versión los incluyen. Las verificaciones se hacen sobre v11, en los dos idiomas donde corresponda. Son T039–T112 de [tasks.md de v10](../010-acciones-vehiculo/tasks.md), con lo que les falta según su sección "Cierre (2026-12-13)":
  - T039–T045 (V2–V8 de v10): el celular y la tablet reales, con el dedo; TalkBack y VoiceOver; dos dispositivos reales, con el modo avión; el modo de alto contraste de Windows; y los tiempos en el celular de referencia;
  - T046–T112: lo que dice el comienzo de "Verificaciones que vienen de 009" en ese archivo, menos lo que ya se probó. De T112 faltan Firefox, Safari y los celulares;
  - dos decisiones del dueño: CL13 de v10 a 320 px con la letra al 200 %, y la patente en el registro de la base de datos al agregar una repetida (de v3).

### Fuera de alcance

- Otros idiomas o variantes, como inglés británico o portugués.
- Elegir la unidad de distancia o el formato de fecha aparte del idioma.
- Galones, consumo u otras unidades.
- Otras monedas además de ARS y USD.
- Convertir montos de una moneda a otra, cotizaciones o totales.
- Traducir lo que escribe el dueño.
- Direcciones distintas según el idioma, como /en/login.
- Un selector de idioma en el menú de la cuenta.
- Patentes de otros países, como las de Estados Unidos (aclaración del 2026-12-13).
- Volver a enviar en el idioma nuevo los emails que ya se enviaron (CL8).
- Un título de pestaña distinto por pantalla, como "Log in · Guantera" (aclaración del 2026-12-13, clarify).
- Todo lo que ya estaba fuera de alcance en v1 a v10, salvo lo que esta versión incluye. Son:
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
    - preferencias: tema o notificaciones (el idioma entra en esta versión);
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
  - **Kilometraje actual**:
    - historial de kilometrajes anteriores, gráficos o promedios de kilómetros por día;
    - calcular cuántos kilómetros se hicieron desde el último service;
    - recordatorios o avisos por kilometraje, como el próximo service a cierta cantidad de kilómetros;
    - actualizar el kilometraje desde "Mis vehículos" o al agregar un vehículo;
    - borrar el kilometraje actual o elegir a mano su fecha;
    - avisar cuando el número cargado es menor que el anterior;
    - otras unidades además de kilómetros y millas;
    - mostrar la fecha del kilometraje en "Mis vehículos";
    - completar el campo "Kilometraje" de un service nuevo con el kilometraje actual;
    - que la fecha del kilometraje siga a la del service que lo hizo subir cuando a ese service se le cambia solo la fecha.
  - **Services**:
    - mover un service de un vehículo a otro;
    - importar datos;
    - otros datos del service;
    - recordatorios;
    - totales, estadísticas o comparaciones;
    - buscar en otros datos del service además de "Qué se hizo";
    - filtrar por rango de fechas, kilometraje, costo o moneda;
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
    - otros cambios al contenido de la libreta además de la línea del kilometraje actual, el idioma y la moneda;
    - compartir la libreta desde la app;
    - la accesibilidad de la libreta PDF.
  - **Diseño e idioma**:
    - modo oscuro, elegir colores o temas;
    - cambiar la foto de perfil, subir una propia o mostrar iniciales;
    - logo, ilustraciones o fotos;
    - elementos 3D, parallax, sonidos o animaciones decorativas;
    - emojis, íconos de otra familia o íconos junto a datos y en títulos;
    - banderas para elegir el idioma (RN1).
  - **Direcciones**:
    - mostrar "No encontramos lo que buscás." en cualquier dirección desconocida;
    - cortes de pantalla que no crezcan con la letra del navegador;
    - sacar las direcciones viejas en español;
    - una dirección propia para el menú "Más acciones".
  - **Barra de acciones**:
    - una barra de acciones del vehículo que quede fija al desplazarse;
    - un botón flotante para "Agregar service";
    - mover a una barra o a un menú las acciones de otras pantallas.
