# Feature Specification: Guantera v1 — Libreta de services

**Feature Branch**: `001-libreta-services`

**Created**: 2026-11-28

**Status**: Approved

**Input**: User description: "Especificación: Guantera v1. El dueño registra la patente de su vehículo, carga cada service y descarga una libreta en PDF con todo el historial. Incluye objetivo, usuarios, HU1–HU5, RF1–RF12, RN1–RN7, CA1–CA22, CL1–CL13 y lo que queda fuera de alcance."

## Clarifications

### Session 2026-11-28

- Q: ¿Guantera tiene que funcionar sin conexión a internet? → A: No. Hace falta internet para abrir Guantera. Funcionar sin conexión queda fuera de alcance.
- Q: Al cargar un service, ¿la fecha arranca vacía o con la de hoy? → A: Vacía. El dueño siempre la elige, así no quedan fechas equivocadas al cargar tickets viejos.
- Q: ¿Cómo se puede escribir el costo? → A: De forma flexible: con o sin "$", con o sin puntos de miles, y con coma o punto como decimal cuando le siguen 1 o 2 dígitos al final.
- Q: ¿Qué textos se usan para los mensajes, confirmaciones y títulos que la descripción no define? → A: Los de la sección "Textos de la interfaz".
- Q: ¿Se aceptan los supuestos propuestos (letras de la patente, límites de la fecha, puntos en el kilometraje, saltos de línea, desempate del orden, privacidad, dos pestañas, dispositivos y metas de tiempo)? → A: Sí, todos. Quedan en las reglas de negocio, los casos límite y la sección Assumptions.
- Q: Safari (iPhone y Mac) puede borrar los datos de un sitio si pasan 7 días de uso de Safari sin abrirlo. ¿Cómo maneja Guantera ese riesgo? → A: Se acepta como limitación de esta versión. Queda como caso límite (CL25) y supuesto, SC-003 vale mientras el navegador no borre los datos y el aviso de RF11 queda igual.
- Q: Un texto de 500 caracteres con muchos renglones cortos no entra legible en una hoja A5. ¿Cómo se resuelve? → A: "Qué se hizo" admite hasta 20 renglones (19 saltos de línea). Al llegar al renglón 20 no deja agregar más y muestra "Máximo 20 renglones." Si se pega un texto con más renglones, quedan los primeros 20 y aparece el mismo mensaje.
- Q: ¿Qué nivel de accesibilidad tiene que cumplir Guantera? → A: La app cumple WCAG 2.2 nivel AA. Se puede usar entera con teclado y con TalkBack o VoiceOver, tiene buen contraste y funciona con la letra agrandada al 200 %. La libreta PDF no entra en este requisito.
- Q: ¿Qué textos llevan los botones, campos y pantallas que la spec no nombra, cómo se sale de un formulario sin guardar y qué se ve mientras se arma la libreta? → A: Los de la lista agregada a "Textos de la interfaz". Cancelar vuelve atrás sin guardar y sin pedir confirmación. Mientras se arma la libreta se ve "Armando la libreta…" y el botón no se puede volver a tocar.
- Q: ¿Con qué celular concreto se comprueban SC-001 y SC-002? → A: Con un Android de gama baja-media de hace 3 años, por ejemplo un Samsung Galaxy A14 o un Motorola Moto G23 (ambos de 2023), con Chrome actualizado. Queda como "celular de referencia" en Assumptions.
- Q: (durante `/speckit-plan`) Un PDF solo puede dibujar los caracteres que tiene su tipografía, y los emojis u otros alfabetos no entran en una tipografía común. ¿Qué hace Guantera si "Qué se hizo" tiene un emoji? → A: Se rechaza al tocar Guardar con "Sacá los emojis o símbolos especiales: no se pueden poner en la libreta." Se acepta todo lo que se usa para escribir en español: letras con o sin tilde (incluidas ñ y ü), números, espacios, saltos de línea y los signos de un teclado común. Queda en RN4, CL27 y "Textos de la interfaz".
- Q: (durante `/speckit-analyze`) ¿Qué pasa con una tabulación pegada en "Qué se hizo"? → A: Se guarda como un espacio. Queda en RN4.

## User Scenarios & Testing *(mandatory)*

### Contexto y usuarios

Los dueños de vehículos pierden el historial de services. La libreta de papel se pierde o se moja, los tickets del taller quedan sueltos en la guantera y nadie se acuerda a cuántos kilómetros se cambió el aceite. Cuando hay que vender el vehículo o decidir el próximo service, no hay forma de consultar ni de demostrar qué se hizo. Guantera reemplaza esa libreta de papel.

- **Dueño del vehículo**: cualquier persona con un auto, moto, camioneta u otro vehículo patentado en Argentina. Sabe usar el celular y descargar un archivo. No sabe de tecnología ni tiene por qué saber términos mecánicos. Usa Guantera desde el celular o desde la computadora.
- **Quien recibe la libreta**: un comprador, un mecánico o un familiar. No usa Guantera: solo abre el PDF.

Usos reales:

- Sale del taller con el ticket en la mano y, antes de arrancar, carga el service desde el celular.
- A la noche junta los tickets que tenía en la guantera y carga varios services de una vez desde la computadora.
- Un comprador le pregunta si el vehículo tiene los services al día. Descarga la libreta y se la manda.

### User Story 1 - Registrar la patente del vehículo (Priority: P1)

(HU1) La primera vez que abre Guantera, el dueño escribe la patente de su vehículo. A partir de ahí, todo lo que cargue queda asociado a esa patente.

**Why this priority**: Sin una patente válida no se puede cargar ningún service. Es la puerta de entrada a todo lo demás.

**Independent Test**: Abrir Guantera en un navegador sin datos, ingresar patentes válidas e inválidas y comprobar cuáles se aceptan, cómo se muestran y que la opción de cargar un service solo aparece con una patente válida.

**Acceptance Scenarios**:

1. **Dado** que Guantera se abre por primera vez en un navegador, **cuando** se muestra la pantalla, **entonces** se pide la patente y no aparece la opción de cargar un service. *(CA1)*
2. **Dado** que se pide la patente, **cuando** el dueño ingresa "ab-123-cd", **entonces** la patente se guarda y se muestra como "AB 123 CD". *(CA2)*
3. **Dado** que se pide la patente, **cuando** el dueño ingresa "AB 123 CD", "ABC 123", "A 123 BCD" o "123 ABC", **entonces** se acepta. *(CA3)*
4. **Dado** que se pide la patente, **cuando** el dueño ingresa "AB 12 CD" o la deja vacía, **entonces** aparece "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC." y no se guarda. *(CA4)*
5. **Dado** que hay una patente guardada, **cuando** se muestra la pantalla principal, **entonces** se ven la patente, la opción de cargar un service y el aviso "Tus datos se guardan solo en este dispositivo. Descargá la libreta para tener una copia." *(CA19)*
6. **Dado** que hay una patente guardada, **cuando** el dueño mira la pantalla principal, **entonces** no hay forma de agregar otro vehículo: solo de corregir la patente o eliminar el vehículo. *(RF2)*

---

### User Story 2 - Cargar un service al salir del taller (Priority: P1)

(HU2) Apenas sale del taller, el dueño carga la fecha, el kilometraje, qué se hizo y, si quiere, el costo. El service queda guardado en el dispositivo y aparece en la lista.

**Why this priority**: Es la razón de ser de Guantera: no perder el dato. Junto con la User Story 1 forma el producto mínimo.

**Independent Test**: Con una patente registrada, cargar services con datos válidos e inválidos, ver cuáles se guardan y cómo se muestran en la lista, y cerrar y volver a abrir el navegador.

**Acceptance Scenarios**:

1. **Dado** que hay una patente registrada, **cuando** el dueño abre la carga de un service, **entonces** el campo fecha está vacío.
2. **Dado** el formulario de carga, **cuando** el dueño carga 15/03/2026, "45000", "Cambio de aceite y filtro de aceite" y "85000" y toca Guardar, **entonces** vuelve a la lista y ve "15/03/2026", "45.000 km", "Cambio de aceite y filtro de aceite" y "$ 85.000,00". *(CA5)*
3. **Dado** el formulario de carga, **cuando** el dueño deja el costo vacío y guarda, **entonces** la lista muestra "—" como costo. *(CA6)*
4. **Dado** el formulario de carga, **cuando** el dueño escribe "85000.50" o "$ 85.000,50" como costo y guarda, **entonces** la lista muestra "$ 85.000,50".
5. **Dado** que hoy es 28/11/2026, **cuando** el dueño carga 29/11/2026 como fecha y toca Guardar, **entonces** aparece "La fecha no puede ser posterior a hoy." y el service no se guarda. *(CA7)*
6. **Dado** el formulario de carga, **cuando** el dueño carga "45,5" como kilometraje y toca Guardar, **entonces** aparece "El kilometraje tiene que ser un número entero, sin decimales." y el service no se guarda. *(CA8)*
7. **Dado** el formulario de carga, **cuando** "Qué se hizo" está vacío o tiene solo espacios y el dueño toca Guardar, **entonces** aparece "Ingresá qué se hizo." y el service no se guarda. *(CA9, CL7)*
8. **Dado** el formulario de carga con la fecha, el kilometraje y "Qué se hizo" vacíos, **cuando** el dueño toca Guardar, **entonces** aparecen los tres mensajes a la vez, cada uno al lado de su campo.
9. **Dado** que hay una patente y services guardados, **cuando** el dueño cierra el navegador y vuelve a abrir Guantera, **entonces** la patente y los services siguen ahí. *(CA10)*
10. **Dado** que el dueño cargó un service en el celular, **cuando** abre Guantera en la computadora, **entonces** ese service no aparece. Lo mismo pasa al revés. *(CA22)*
11. **Dado** el formulario de carga con datos escritos, **cuando** el dueño toca Cancelar, **entonces** vuelve a la lista, no se guarda nada y no se pide confirmación.
12. **Dado** el formulario de carga, **cuando** "Qué se hizo" dice "Cambio de aceite 🚗" y el dueño toca Guardar, **entonces** aparece "Sacá los emojis o símbolos especiales: no se pueden poner en la libreta." y el service no se guarda. *(CL27)*

---

### User Story 3 - Ver los services ordenados (Priority: P2)

(HU3) En la pantalla principal, el dueño ve sus services del más reciente al más antiguo, para saber cuándo y a cuántos kilómetros hizo el último.

**Why this priority**: Responde la pregunta de todos los días ("¿cuándo cambié el aceite?"). La User Story 2 ya muestra lo cargado; esta historia agrega el orden.

**Independent Test**: Cargar los tres services del ejemplo de RN6 en cualquier orden y revisar el orden de la lista.

**Acceptance Scenarios**:

1. **Dado** que se cargaron, en cualquier orden, un service del 10/01/2026 a 30.000 km, uno del 15/03/2026 a 45.000 km y uno del 15/03/2026 a 45.200 km, **cuando** el dueño mira la lista, **entonces** ve 45.200 km, 45.000 km y 30.000 km, en ese orden. *(RN6)*
2. **Dado** una lista con services, **cuando** el dueño carga uno con fecha anterior a todos, **entonces** aparece último en la lista. *(CL9)*
3. **Dado** que hay una patente y ningún service, **cuando** el dueño mira la pantalla principal, **entonces** ve "Todavía no cargaste ningún service." y el aviso de RF11.

---

### User Story 4 - Descargar la libreta en PDF (Priority: P2)

(HU5) El dueño descarga una libreta en PDF con todos sus services, para mandársela a un comprador, a un mecánico o a un familiar.

**Why this priority**: Es lo que reemplaza a la libreta de papel y lo que permite demostrar qué se hizo. Necesita services cargados (User Story 2).

**Independent Test**: Con los tres services del ejemplo de RN6 cargados, descargar la libreta y revisar el archivo: nombre, cantidad de hojas, tamaño y contenido de cada hoja.

**Acceptance Scenarios**:

1. **Dado** los tres services del ejemplo de RN6, **cuando** el dueño descarga la libreta, **entonces** el PDF tiene 4 hojas A5 verticales: portada, Service N.º 1 (30.000 km), Service N.º 2 (45.000 km) y Service N.º 3 (45.200 km). *(CA13)*
2. **Dado** esa misma libreta, **cuando** se mira la portada, **entonces** dice "Guantera", "Libreta de services", la patente, "Descargada el" con la fecha del día de la descarga y "3 services registrados". *(CA14)*
3. **Dado** un único service cargado, **cuando** se descarga la libreta, **entonces** la portada dice "1 service registrado".
4. **Dado** la patente AB 123 CD, **cuando** se descarga la libreta, **entonces** el archivo se llama guantera-AB123CD.pdf. *(CA15)*
5. **Dado** un service sin costo, **cuando** se descarga la libreta, **entonces** su hoja muestra "—" como costo. *(CA6)*
6. **Dado** cualquier libreta, **cuando** se mira el pie de cada hoja, portada incluida, **entonces** dice "Página X de Y".
7. **Dado** que no hay services cargados, **cuando** el dueño toca descargar, **entonces** aparece "Todavía no cargaste ningún service." y no se descarga nada. *(CA16)*
8. **Dado** los mismos services cargados en un celular y en una computadora, **cuando** se descarga la libreta desde cada uno, **entonces** las dos tienen el mismo contenido de RN7. *(CA21)*
9. **Dado** que el dueño tocó Descargar libreta, **cuando** la libreta todavía se está armando, **entonces** se ve "Armando la libreta…" y el botón no se puede volver a tocar hasta que termina.

---

### User Story 5 - Corregir o borrar un service (Priority: P3)

(HU4) Si el dueño se equivocó al cargar un service, lo edita o lo borra, para que el registro no tenga errores.

**Why this priority**: Evita que un error quede para siempre, pero el producto ya sirve sin esto.

**Independent Test**: Editar y eliminar services y comprobar el resultado en la lista y en una libreta descargada después.

**Acceptance Scenarios**:

1. **Dado** un service a 45.000 km, **cuando** el dueño lo edita a 46.000 km y guarda, **entonces** la lista muestra "46.000 km" y la libreta descargada después también. *(CA11)*
2. **Dado** un service en edición, **cuando** el dueño ingresa un dato inválido y toca Guardar, **entonces** aparecen los mismos mensajes que al cargar y el cambio no se guarda.
3. **Dado** tres services, **cuando** el dueño cambia la fecha de uno a una anterior a la de los otros, **entonces** el service se reubica según RN6 y la numeración de la libreta se ajusta. *(CL9)*
4. **Dado** un service del 15/03/2026 a 45.000 km, **cuando** el dueño toca eliminar, **entonces** aparece "¿Eliminar el service del 15/03/2026 a 45.000 km? No se puede deshacer." con los botones Eliminar y Cancelar. *(CA12)*
5. **Dado** esa confirmación, **cuando** el dueño toca Cancelar, **entonces** el service sigue en la lista. *(CA12)*
6. **Dado** esa confirmación, **cuando** el dueño toca Eliminar, **entonces** el service desaparece de la lista y de la libreta que se descargue después. *(CA12)*

---

### User Story 6 - Corregir la patente o eliminar el vehículo (Priority: P3)

(RF3, RF4) El dueño corrige una patente mal escrita sin perder sus services, o elimina el vehículo con todo su historial para empezar de cero.

**Why this priority**: Cubre errores al escribir la patente y el cambio de vehículo. Se usa poco.

**Independent Test**: Con services cargados, corregir la patente y descargar la libreta. Después, eliminar el vehículo y comprobar que se vuelve a pedir una patente.

**Acceptance Scenarios**:

1. **Dado** la patente AB 123 CD con services, **cuando** el dueño la corrige a "AC 456 DE", **entonces** los services siguen y la libreta nueva muestra "AC 456 DE" y se llama guantera-AC456DE.pdf. *(CA17)*
2. **Dado** la patente AB 123 CD, **cuando** el dueño intenta corregirla con un formato no válido, **entonces** aparece el mensaje de RN1 y queda AB 123 CD. *(CL3)*
3. **Dado** un vehículo con services, **cuando** el dueño toca eliminar el vehículo, **entonces** aparece "¿Eliminar el vehículo AB 123 CD y todos sus services? No se puede deshacer. Si querés una copia, descargá la libreta antes." con los botones Eliminar y Cancelar. *(CA18)*
4. **Dado** esa confirmación, **cuando** el dueño toca Cancelar, **entonces** el vehículo y sus services siguen.
5. **Dado** esa confirmación, **cuando** el dueño toca Eliminar, **entonces** no queda ningún service y se vuelve a pedir una patente. *(CA18)*

---

### Edge Cases

- **CL1** — Patente con minúsculas, espacios o guiones: se acepta y se muestra en el formato de RN1.
- **CL2** — Patente extranjera o con otro formato: se rechaza con el mensaje de RN1.
- **CL3** — Corrección de la patente con un formato no válido: no se guarda y queda la anterior.
- **CL4** — Service con menos kilómetros que uno anterior: se acepta. No se compara con otros services, porque el cuentakilómetros pudo haberse cambiado.
- **CL5** — Dos services el mismo día: se guardan los dos y se ordenan según RN6.
- **CL6** — El mismo service cargado dos veces: se guardan los dos. El dueño puede eliminar uno.
- **CL7** — "Qué se hizo" con solo espacios: se considera vacío y no se guarda.
- **CL8** — "Qué se hizo" de más de 500 caracteres: no deja escribir más y muestra "Máximo 500 caracteres."
- **CL9** — Service con fecha anterior a otros: se ubica según su fecha y la numeración de la libreta se ajusta.
- **CL10** — 100 services: la libreta tiene 101 hojas y los incluye a todos.
- **CL11** — Datos del navegador borrados, ventana de incógnito u otro dispositivo: no se ven los datos. Es una limitación de esta versión y por eso existe el aviso de RF11.
- **CL12** — Guantera se cierra a mitad de la carga de un service: se pierde lo que no se guardó.
- **CL13** — Services cargados en el celular y Guantera abierta después en la computadora: se ve un registro separado. Cada dispositivo tiene su propio vehículo y sus propios services, y no se mezclan.
- **CL14** — Fecha anterior al 01/01/1900, que no existe (31/02/2026) o con el año incompleto (15/03/26): se rechaza con "La fecha no es válida. Usá el formato DD/MM/AAAA."
- **CL15** — Fecha futura ingresada: aparece el mensaje de RN2. No alcanza con impedir que se elija.
- **CL16** — Kilometraje con puntos mal ubicados ("4.5000", "45.5"): se rechaza con el mensaje de RN3.
- **CL17** — Kilometraje mayor a 2.000.000: se rechaza con "El kilometraje no puede superar los 2.000.000 km."
- **CL18** — Costo escrito con punto decimal ("85000.50") o con "$" ("$ 85.000"): se acepta según RN5. Un costo con 3 decimales ("85000,555") se rechaza con el mensaje de costo inválido.
- **CL19** — Texto de más de 500 caracteres pegado en "Qué se hizo": quedan los primeros 500 y aparece "Máximo 500 caracteres."
- **CL20** — "Qué se hizo" con saltos de línea: se respetan en la lista y en la libreta. Un texto de 500 caracteres y 20 renglones entra completo en su hoja.
- **CL21** — Dos services con la misma fecha y el mismo kilometraje: el que se cargó primero va primero en la libreta y último en la lista.
- **CL22** — Guantera abierta en dos pestañas del mismo navegador: guardar en una no borra lo guardado en la otra.
- **CL23** — El navegador no permite guardar datos: aparece "No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador." y el cambio no se muestra como guardado.
- **CL24** — Sin conexión a internet: no se garantiza que Guantera abra. Funcionar sin conexión está fuera de alcance. Los datos guardados en el dispositivo no se pierden por eso.
- **CL25** — El navegador borra por su cuenta los datos de Guantera (por ejemplo, Safari en iPhone o Mac después de 7 días de uso de Safari sin abrir Guantera): se pierden la patente y los services, igual que en CL11. Es una limitación de esta versión. El aviso de RF11 queda igual.
- **CL26** — "Qué se hizo" con más de 20 renglones, escritos o pegados: no deja agregar un renglón más. Si se pega un texto con más renglones, quedan los primeros 20. En los dos casos aparece "Máximo 20 renglones."
- **CL27** — "Qué se hizo" con emojis (🚗, ✅), con símbolos que la libreta no puede mostrar (→, ✓, ★) o con letras de otros alfabetos (griego, chino): al tocar Guardar aparece "Sacá los emojis o símbolos especiales: no se pueden poner en la libreta." y el service no se guarda. Pasa lo mismo al editar.

## Requirements *(mandatory)*

### Functional Requirements

**Vehículo**

- **FR-001** *(RF1)*: El sistema debe pedir la patente la primera vez que se abre Guantera y cada vez que no hay un vehículo registrado. Mientras no haya una patente válida según RN1, no debe ofrecer la opción de cargar un service.
- **FR-002** *(RF2)*: El sistema debe permitir un solo vehículo.
- **FR-003** *(RF3)*: El sistema debe permitir corregir la patente, sin pedir confirmación y conservando todos los services. Si la patente nueva no cumple RN1, no se guarda y queda la anterior. Con Cancelar, queda la anterior sin pedir confirmación.
- **FR-004** *(RF4)*: El sistema debe permitir eliminar el vehículo junto con todos sus services, después de pedir confirmación. Si se cancela, no cambia nada. Si se confirma, vuelve a pedir una patente.

**Services**

- **FR-005** *(RF5)*: El sistema debe permitir cargar un service con fecha (obligatoria, RN2), kilometraje (obligatorio, RN3), qué se hizo (obligatorio, RN4) y costo (opcional, RN5).
- **FR-006**: Al tocar Guardar con uno o más datos inválidos, el sistema no debe guardar el service y debe mostrar a la vez todos los mensajes que correspondan, cada uno al lado de su campo. Las únicas excepciones son "Máximo 500 caracteres." y "Máximo 20 renglones.", que aparecen al llegar a cada límite.
- **FR-007**: Después de guardar un service, el sistema debe volver a la lista, donde el service ya se ve. Con Cancelar, al cargar o al editar, debe volver a la lista sin guardar nada y sin pedir confirmación.
- **FR-008** *(RF6)*: El sistema debe mostrar en la pantalla principal la lista de services, en el orden de RN6, con la fecha, el kilometraje, el texto completo de "Qué se hizo" y el costo de cada uno. Sin services, muestra "Todavía no cargaste ningún service."
- **FR-009** *(RF7)*: El sistema debe permitir editar cualquier dato de un service, con las mismas reglas y los mismos mensajes que al cargarlo.
- **FR-010** *(RF8)*: El sistema debe permitir eliminar un service, después de pedir confirmación. Si se cancela, el service sigue.

**Libreta**

- **FR-011** *(RF9)*: El sistema debe permitir descargar la libreta en PDF con todos los services del vehículo, según RN7. Mientras la arma, debe mostrar "Armando la libreta…" y no dejar volver a tocar Descargar libreta hasta que termine.
- **FR-012**: Si no hay services, al tocar descargar el sistema debe mostrar "Todavía no cargaste ningún service." y no descargar nada.

**Datos**

- **FR-013** *(RF10)*: El sistema debe conservar el vehículo y sus services al cerrar y volver a abrir Guantera en el mismo navegador del mismo dispositivo. Cada navegador de cada dispositivo tiene su propio vehículo y sus propios services, y no se mezclan.
- **FR-014** *(RF11)*: El sistema debe mostrar siempre, en la pantalla principal, el aviso "Tus datos se guardan solo en este dispositivo. Descargá la libreta para tener una copia.", también cuando la lista está vacía.
- **FR-015**: Ningún dato del vehículo ni de los services debe salir del dispositivo, tampoco para armar la libreta.
- **FR-016**: Si el navegador no permite guardar un cambio (patente, service nuevo, edición o eliminación), el sistema debe mostrar "No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador." y no debe mostrar el cambio como guardado.
- **FR-017**: Si Guantera está abierta en dos pestañas del mismo navegador, guardar un cambio en una no debe borrar lo guardado en la otra.

**Dispositivos e idioma**

- **FR-018** *(RF12)*: El sistema debe poder usarse completo (cargar, editar, eliminar y descargar) desde el navegador de un celular o de una computadora. En celulares desde 320 píxeles de ancho, sin hacer zoom ni desplazarse de costado.
- **FR-019**: Toda la interfaz, los mensajes y la libreta deben estar en español de Argentina, con voseo, y usar exactamente los textos de esta spec.
- **FR-020**: La app debe cumplir WCAG 2.2 nivel AA. Tiene que poder usarse entera (registrar y corregir la patente, cargar, editar y eliminar services, eliminar el vehículo y descargar la libreta) solo con teclado y con el lector de pantalla del celular (TalkBack en Android, VoiceOver en iPhone), y seguir funcionando con la letra agrandada al 200 %. La libreta PDF no entra en este requisito.

### Reglas de negocio

#### RN1. Patente

Se aceptan solo estos cuatro formatos:

| Formato | Ejemplo | Se usa en |
|---------|---------|-----------|
| 2 letras, 3 números, 2 letras | AB 123 CD | Autos y camionetas, formato Mercosur |
| 3 letras, 3 números | ABC 123 | Autos y camionetas, formato anterior |
| 1 letra, 3 números, 3 letras | A 123 BCD | Motos, formato Mercosur |
| 3 números, 3 letras | 123 ABC | Motos, formato anterior |

- Las letras válidas son de la A a la Z, sin Ñ ni tildes.
- Se puede escribir en minúsculas, con o sin espacios o guiones, en cualquier posición. "ab-123-cd", "ab123cd", "A B-123 CD" y "AB 123 CD" son la misma patente y se muestran como "AB 123 CD".
- Cualquier otro carácter (por ejemplo, puntos o barras), cualquier otro formato o una patente vacía se rechazan con el mensaje: "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC."

#### RN2. Fecha

- Obligatoria, con formato DD/MM/AAAA. Al cargar un service, el campo arranca vacío.
- Va desde el 01/01/1900 hasta hoy, inclusive. "Hoy" es la fecha del dispositivo.
- No puede ser posterior a hoy. Si hoy es 28/11/2026, se acepta 28/11/2026 y se rechaza 29/11/2026 con el mensaje: "La fecha no puede ser posterior a hoy." Si se ingresa una fecha futura, el mensaje tiene que aparecer: no alcanza con impedir que se elija.
- Una fecha vacía se rechaza con "Ingresá la fecha del service."
- Una fecha que no existe (31/02/2026), con el año incompleto (15/03/26) o anterior al 01/01/1900 se rechaza con "La fecha no es válida. Usá el formato DD/MM/AAAA."

#### RN3. Kilometraje

- Obligatorio. Número entero entre 0 y 2.000.000.
- Se puede escribir con o sin puntos de miles: "45000" y "45.000" son lo mismo y se muestran como "45.000 km". Los puntos solo valen como separadores de miles bien ubicados: "1.200.000" se acepta; "4.5000" y "45.5" se rechazan.
- Decimales, letras, números negativos o puntos mal ubicados se rechazan con el mensaje: "El kilometraje tiene que ser un número entero, sin decimales." Ejemplo: "45,5" se rechaza.
- Un kilometraje vacío se rechaza con "Ingresá el kilometraje."
- Un kilometraje mayor a 2.000.000 se rechaza con "El kilometraje no puede superar los 2.000.000 km."
- No se compara con el kilometraje de otros services (CL4).

#### RN4. Qué se hizo

- Obligatorio. Texto libre de 1 a 500 caracteres y hasta 20 renglones. Ejemplo: "Cambio de aceite y filtro de aceite".
- Los espacios del principio y del final no se guardan ni cuentan para el límite. Un texto con solo espacios se considera vacío y se rechaza con "Ingresá qué se hizo."
- Se permiten saltos de línea, y se respetan en la lista y en la libreta.
- Una tabulación, que solo llega pegando texto, se guarda como un espacio.
- Al llegar a 500 caracteres no deja escribir más y muestra "Máximo 500 caracteres." Si se pega un texto más largo, quedan los primeros 500 y aparece el mismo mensaje.
- Al llegar a 20 renglones (19 saltos de línea) no deja agregar otro renglón y muestra "Máximo 20 renglones." Si se pega un texto con más renglones, quedan los primeros 20 y aparece el mismo mensaje.
- Solo admite caracteres que la libreta puede mostrar: letras con o sin tilde (incluidas ñ y ü), números, espacios, saltos de línea y los signos de un teclado común, por ejemplo . , ; : ¿ ? ¡ ! " ' ( ) - – — … / $ € % º ª °. Los emojis (🚗, ✅), otros símbolos (→, ✓, ★) y las letras de otros alfabetos (griego, chino) se rechazan al tocar Guardar con "Sacá los emojis o símbolos especiales: no se pueden poner en la libreta." (CL27).

#### RN5. Costo

- Opcional. En pesos argentinos, con hasta 2 decimales, entre $ 0,00 y $ 999.999.999,99.
- Se puede escribir con o sin "$" y con o sin puntos de miles. Una coma o un punto seguidos de 1 o 2 dígitos al final son decimales. Un punto seguido de 3 dígitos es separador de miles.

| Se escribe | Se muestra |
|------------|------------|
| 85000 | $ 85.000,00 |
| 85000,5 | $ 85.000,50 |
| 85000.50 | $ 85.000,50 |
| 85.000,50 | $ 85.000,50 |
| $ 85.000 | $ 85.000,00 |
| 0 | $ 0,00 (por ejemplo, un service hecho en garantía) |
| (vacío) | — |

- Letras, números negativos o más de 2 decimales (por ejemplo, "85000,555") se rechazan con "El costo tiene que ser un monto en pesos, con hasta 2 decimales."
- Un costo mayor al máximo se rechaza con "El costo no puede superar $ 999.999.999,99."

#### RN6. Orden de los services

- En la lista de la app: del más reciente al más antiguo.
- En la libreta: del más antiguo al más reciente, como una libreta de papel que se va llenando.
- Si dos services tienen la misma fecha, se ordenan por kilometraje.
- Si además tienen el mismo kilometraje, en la libreta va primero el que se cargó primero. La lista es siempre la libreta al revés.
- Ejemplo con tres services: 10/01/2026 a 30.000 km, 15/03/2026 a 45.000 km y 15/03/2026 a 45.200 km.
  - La lista muestra: 45.200 km, 45.000 km, 30.000 km.
  - La libreta muestra: 30.000 km, 45.000 km, 45.200 km.

#### RN7. Contenido exacto de la libreta

- Tamaño A5 vertical (media hoja A4).
- **Hoja 1, portada**: "Guantera", "Libreta de services", la patente en el formato de RN1 (por ejemplo, "AB 123 CD"), "Descargada el DD/MM/AAAA" con la fecha del dispositivo al descargar, y la cantidad de services ("3 services registrados" o "1 service registrado").
- **Una hoja por service**, en el orden de la libreta de RN6, con "Service N.º X" (numerado desde 1) y cada dato con su título: Fecha, Kilometraje, Qué se hizo y Costo. Los datos usan los formatos de RN2 a RN5; sin costo, se muestra "—". "Qué se hizo" va completo, con sus saltos de línea, y entra en su hoja aunque tenga 500 caracteres y 20 renglones.
- **Pie de cada hoja**, portada incluida: "Página X de Y".
- La libreta no incluye ningún otro dato. Los títulos de los datos no cuentan como otro dato.
- La cantidad de hojas es la cantidad de services más 1.
- La numeración se calcula al descargar: si se carga, edita o elimina un service, la próxima libreta se renumera.
- El archivo se llama guantera-[patente sin espacios].pdf. Ejemplos: guantera-AB123CD.pdf, guantera-123ABC.pdf.

### Textos de la interfaz

| Situación | Texto |
|-----------|-------|
| Patente vacía o no válida | La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC. |
| Fecha vacía | Ingresá la fecha del service. |
| Fecha que no existe, con el año incompleto o anterior al 01/01/1900 | La fecha no es válida. Usá el formato DD/MM/AAAA. |
| Fecha posterior a hoy | La fecha no puede ser posterior a hoy. |
| Kilometraje vacío | Ingresá el kilometraje. |
| Kilometraje con decimales, letras, negativo o puntos mal ubicados | El kilometraje tiene que ser un número entero, sin decimales. |
| Kilometraje mayor a 2.000.000 | El kilometraje no puede superar los 2.000.000 km. |
| "Qué se hizo" vacío o con solo espacios | Ingresá qué se hizo. |
| "Qué se hizo" llega a 500 caracteres | Máximo 500 caracteres. |
| "Qué se hizo" llega a 20 renglones | Máximo 20 renglones. |
| "Qué se hizo" con emojis o símbolos que la libreta no puede mostrar | Sacá los emojis o símbolos especiales: no se pueden poner en la libreta. |
| Costo con letras, negativo o con más de 2 decimales | El costo tiene que ser un monto en pesos, con hasta 2 decimales. |
| Costo mayor al máximo | El costo no puede superar $ 999.999.999,99. |
| El navegador no permite guardar | No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador. |
| Confirmación para eliminar un service | ¿Eliminar el service del [fecha] a [kilometraje]? No se puede deshacer. — Botones: Eliminar, Cancelar. Ejemplo: "¿Eliminar el service del 15/03/2026 a 45.000 km? No se puede deshacer." |
| Confirmación para eliminar el vehículo | ¿Eliminar el vehículo [patente] y todos sus services? No se puede deshacer. Si querés una copia, descargá la libreta antes. — Botones: Eliminar, Cancelar. |
| Lista vacía, o descargar sin services | Todavía no cargaste ningún service. |
| Aviso de la pantalla principal | Tus datos se guardan solo en este dispositivo. Descargá la libreta para tener una copia. |
| Pantalla de la patente | Título: Ingresá la patente de tu vehículo — Campo: Patente — Botón: Guardar |
| Pantalla principal | Botones: Cargar service, Descargar libreta, Corregir patente, Eliminar vehículo |
| Cada service de la lista | Botones: Editar, Eliminar |
| Formulario de service | Título: Cargar service o Editar service — Campos: Fecha (ayuda: DD/MM/AAAA), Kilometraje, Qué se hizo, Costo (opcional) — Botones: Guardar, Cancelar |
| Corregir la patente | Título: Corregir patente — Campo: Patente, con la patente actual — Botones: Guardar, Cancelar |
| Mientras se arma la libreta | Armando la libreta… |
| Títulos de cada hoja de service en la libreta | Fecha · Kilometraje · Qué se hizo · Costo |

### Key Entities

- **Vehículo**: el único vehículo registrado en el navegador de ese dispositivo. Su único dato es la patente, guardada y mostrada en el formato de RN1. Tiene cero o más services.
- **Service**: un trabajo hecho al vehículo. Datos: fecha, kilometraje, qué se hizo y costo (opcional). Además se conoce en qué orden se cargó, solo para desempatar el orden de RN6. Ese orden no se muestra.
- **Libreta**: el PDF que se arma cada vez que el dueño la descarga, con una portada y una hoja por service (RN7). Guantera no la guarda.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Desde el celular de referencia (ver Assumptions), el dueño carga un service en menos de 1 minuto, desde que abre Guantera hasta que lo ve en la lista.
- **SC-002**: Una libreta de 100 services se descarga completa (101 hojas) en menos de 10 segundos en el celular de referencia.
- **SC-003**: Después de cerrar y volver a abrir el navegador, se conservan todos los services cargados: ninguno se pierde, mientras el navegador no borre los datos (CL11, CL25).
- **SC-004**: Los 21 criterios de aceptación de la descripción (CA1–CA19, CA21 y CA22) se cumplen al usar la app como lo haría el dueño, desde un celular y desde una computadora.
- **SC-005**: En un celular de 320 píxeles de ancho se puede cargar, editar, eliminar y descargar sin hacer zoom ni desplazarse de costado.
- **SC-006**: La libreta tiene exactamente la cantidad de services más 1 hojas con 1, 3 y 100 services cargados.
- **SC-007**: Quien recibe la libreta la abre en su celular o en su computadora, sin usar Guantera, y encuentra la fecha, el kilometraje, qué se hizo y el costo de cada service.
- **SC-008**: Todo lo que permite la app (registrar y corregir la patente, cargar, editar y eliminar un service, eliminar el vehículo y descargar la libreta) se puede hacer solo con el teclado en una computadora, y solo con TalkBack o VoiceOver en un celular. Con la letra agrandada al 200 % no se corta ni se tapa ningún texto ni botón.

## Assumptions

- El dueño usa un celular o una computadora con una versión de los últimos 2 años de Chrome, Safari, Firefox o Edge.
- El celular de referencia para medir SC-001 y SC-002 es un Android de gama baja-media de hace 3 años, por ejemplo un Samsung Galaxy A14 o un Motorola Moto G23 (ambos de 2023), con Chrome actualizado.
- Hace falta conexión a internet para abrir Guantera. Funcionar sin conexión no es parte de esta versión.
- "Hoy" es la fecha del dispositivo, tanto para validar la fecha de un service como para "Descargada el" en la libreta.
- No hay cuentas. Cualquiera que use el mismo navegador del mismo dispositivo ve los mismos datos. Según el principio 5 de la constitución (v1.1.0), el usuario es ese navegador, así que cada usuario ve únicamente sus propias patentes y services.
- Si se borran los datos del navegador, porque los borra el dueño o porque el navegador los borra por su cuenta (por ejemplo, Safari en iPhone o Mac después de 7 días de uso de Safari sin abrir Guantera), se pierden la patente y los services. El dueño conserva su historial descargando la libreta (CL11, CL25, RF11).
- Corregir la patente no pide confirmación, porque no se pierde nada.
- Quien recibe la libreta tiene algún programa para abrir un PDF, como los que vienen en cualquier celular o computadora.

### Fuera de alcance

- Cuentas, registro, inicio de sesión y contraseñas.
- Pagos y planes.
- Más de un vehículo.
- Compartir o sincronizar los datos entre el celular y la computadora, o entre navegadores.
- Recuperar los datos si se borran.
- Importar datos, incluso desde una libreta descargada de Guantera.
- Datos del vehículo además de la patente: tipo, marca, modelo, año o color.
- Datos del service además de los cuatro de RF5: taller, mecánico, repuestos, fotos o tickets.
- Recordatorios o avisos del próximo service.
- Totales, estadísticas o gráficos.
- Buscar o filtrar services.
- Compartir la libreta desde la app. El dueño la comparte por su cuenta.
- Verificar que la patente exista en un registro oficial.
- Otros idiomas o monedas.
- Funcionar sin conexión a internet.
- Accesibilidad de la libreta PDF, por ejemplo que un lector de pantalla la lea en orden.
