# Mapa de specs

Qué specs hay, qué aporta cada una, en qué estado está y qué cambió de las anteriores. Se actualiza en cada `/speckit-plan` y cada vez que una spec cambia de estado (ver `CLAUDE.md`).

## Specs

| #   | Nombre                                                  | Qué aporta                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Estado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Rama                                                                                                     |
| --- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 001 | Guantera v1 — Libreta de services                       | Registrar la patente; cargar, editar y eliminar services (fecha, kilometraje, qué se hizo y costo opcional); verlos ordenados; corregir la patente o eliminar el vehículo; descargar la libreta PDF A5 (portada + una hoja por service). SPA sin backend, con los datos en `localStorage`.                                                                                                                                                                                                                                                                                                                                                                          | Cerrada el 2026-11-28 y mergeada en `main` (PR #1). **Modificada por 002** (ver 001 -> 002): sigue vigente salvo la persistencia, el aviso de privacidad y la regla de red. Sus verificaciones manuales pendientes pasaron a 002. **La modifica 003**, cerrada (ver 001 -> 003): de un vehículo a hasta 20 por cuenta. **La modifica 004**, cerrada (ver 001 -> 004): búsqueda y filtro, fecha de hoy al cargar y estilo de la libreta.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `001-libreta-services`                                                                                   |
| 002 | Guantera v2 — Cuentas y datos en todos los dispositivos | Cuentas con email y contraseña, confirmación por email, inicio y cierre de sesión, recuperación de la contraseña y eliminación de la cuenta. El vehículo y los services quedan en la cuenta y se ven desde cualquier dispositivo, con reglas para cambios desde dos a la vez. Suma copias diarias, registro de actividad, límite de emails y la prueba de 1.000 dueños. El repo pasa a `client/` + `server/` (Fastify + PostgreSQL).                                                                                                                                                                                                                                | Cerrada el 2026-11-29, reabierta ese día para la Fase 11 de bugs (T178–T180) y cerrada otra vez. Todo mergeado en `main` (PR #2, #3 y #4). **Modifica 001** (ver 001 -> 002). **La modifica 003**, cerrada (ver 002 -> 003). Sus verificaciones pendientes pasaron a 003 (T159, T167–T177 y las comprobaciones de T178 y T179), y de ahí a 004, con las de 003. **La modifica 004**, cerrada (ver 002 -> 004): encabezado, pantallas sin sesión, enlaces que ya no sirven y esperas. **La modifica 005**, creada (ver 002 -> 005): el Email de las pantallas sin sesión pasa a ser un campo de texto con el teclado de email.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `002-cuentas-sincronizacion`, `002-cuentas-sincronizacion-bugfixes`, `002-cuentas-sincronizacion-cierre` |
| 003 | Guantera v3 — Varios vehículos en la misma cuenta       | Hasta 20 vehículos por cuenta, cada uno con sus services y su libreta. Al entrar se ve "Mis vehículos", con la patente y la cantidad de services de cada uno. Se agrega un vehículo, se abre su pantalla, que tiene su propia dirección, y se vuelve a la lista en un toque. La patente no se repite dentro de la cuenta. Suma reglas para agregar y eliminar vehículos desde dos dispositivos a la vez, y la prueba de 1.000 dueños pasa a incluir cuentas con 20 vehículos de 100 services.                                                                                                                                                                       | Cerrada el 2026-11-29 y mergeada en `main` (PR #6). T001–T076 y T090 hechas, y lo que se puede probar en Chrome de escritorio, verificado por un agente (cierre de la Fase 9 de su `tasks.md`). Pasan a 004 las verificaciones manuales T077–T089 (incluyen las pendientes de 002), T069 (`nplus1` no ve las rutas de `/api`) y el bug de T076: Volver a Mis vehículos necesita dos toques después de "Este service fue eliminado desde otro dispositivo.". **Modifica 001 y 002** (ver 001 -> 003 y 002 -> 003). **La modifica 004**, cerrada (ver 003 -> 004): tarjetas de vehículo con el último service, ventanas en lugar de pantallas y "← Mis vehículos". **La modifica 005**, creada (ver 003 -> 005): "Mis vehículos" de a 12 por página.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `003-varios-vehiculos`, `003-varios-vehiculos-cierre`                                                    |
| 004 | Guantera v4 — Diseño, búsqueda y último service         | Estilo visual propio en toda la app: los colores de la patente Mercosur (azul patente, con el encabezado como franja azul), tipografías Inter y Barlow Semi Condensed (esta, solo para "Guantera" y la chapa), cinco tipos de botón (los de eliminar, en rojo), campos con pista fija, tarjetas, ventanas, avisos breves y tarjetas grises mientras carga. Encabezado con "Guantera" y Cerrar sesión, y pantallas para celular, tablet y computadora. Suma la búsqueda en "Qué se hizo" y el filtro por año en los services, y el último service de cada vehículo en "Mis vehículos" y en su pantalla. La libreta cambia de tipografías y colores, no de contenido. | Creada y planificada el 2026-11-30. Implementada el 2026-12-01, cerrada ese día, reabierta ese mismo día para una auditoría de espaciados, tipografía y botones (`auditoria-ui.md`), aplicada en la Fase 17, y cerrada otra vez; después de T144–T148, el dueño la dio por terminada. El commit lo hace el dueño. T001–T089, T117 y T118–T148 hechas (T144 a T148, detalles que encontró el dueño: la alineación de la ventana del service, la flecha del filtro por año y el subrayado de "← Mis vehículos" y de "Cerrar sesión", que pasa a verse solo al pasar el mouse). Por aclaraciones del dueño, la Fase 12 cambia Newsreader por Inter en los títulos y Barlow Semi Condensed en "Guantera" y la chapa, la Fase 13 cambia el papel y el verde inglés por la paleta de la patente Mercosur y las Fases 14 y 15 achican los espacios de los formularios. En el cierre (Fase 16), un agente verificó en Chrome de escritorio lo que se puede probar ahí y corrigió un bug: la ventana de un service conservaba los datos de otro al cambiar la dirección (T137). Pasan a la próxima spec las verificaciones manuales T090–T116 (incluyen T077–T089 de 003 y las pendientes de 002), T069 (`nplus1` no ve las rutas de `/api`), la comprobación de los 48 px con pantalla táctil en el celular real y la decisión sobre `autocomplete="username"` en los campos de email (lista en el cierre final de su `tasks.md`). Corrige el bug de los dos toques de 003 con su FR-018. **Modifica 001, 002 y 003** (ver 001 -> 004, 002 -> 004 y 003 -> 004). **La modifica 005**, creada (ver 004 -> 005): los services de a 10 por página, la búsqueda y el filtro en todas las páginas y las tarjetas grises al cambiar de página. Lo que pasaba a la próxima spec pasa a 005. | `004-diseno-busqueda`                                                                                    |
| 005 | Guantera v5 — Listas paginadas                          | "Mis vehículos" y la lista de services de cada vehículo se ven de a páginas (12 vehículos y 10 services), con un mismo paginador: "Anterior", "Página X de Y" y "Siguiente". Cada página se pide al mostrarla, también en "Mis vehículos". La búsqueda y el filtro por año siguen buscando en todos los services del vehículo y muestran los resultados de a páginas. Suma reglas para la página que se ve al entrar, al actualizar y después de agregar, editar o eliminar, para los cambios desde otro dispositivo y para la espera, y los tiempos con 1.000 services por vehículo. La libreta no cambia.                                                         | Creada el 2026-12-01 con `/speckit-specify`, después de cuatro aclaraciones del dueño: al agregar un vehículo se sigue abriendo su pantalla, el paginador va en dos filas en el celular, Atrás sale de la pantalla y "Mis vehículos" pide cada página. Recibe de 004 las verificaciones manuales T090–T116 (con las de 003 y 002), la comprobación de los 48 px con pantalla táctil en el celular real, T069 y la decisión sobre `autocomplete="username"`. Planificada el mismo día con `/speckit-plan`: el dueño decidió que el Email pase a ser un campo de texto con el teclado de email (Clarifications), y el plan arma las páginas en el server, con la búsqueda en el cuerpo del pedido para que no quede en ningún registro. **Modifica 002, 003 y 004** (ver 002 -> 005, 003 -> 005 y 004 -> 005).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `005-listas-paginadas`                                                                                   |

## Notas de relación entre specs

### 001 -> 002

002 parte de 001 y mantiene la patente, los services, la libreta, RN1–RN7 de 001, sus textos y los requisitos de dispositivos, idioma y accesibilidad. El detalle está en "Cambios sobre v1" de la spec 002. Lo que cambia:

- **Datos**: pasan de `localStorage` (FR-013 de 001) a la cuenta en el server (FR-013 de 002). El código de v1 se movió a `client/` y se borró `storageService.ts`.
- **Patente** (FR-001 de 001): se pide cuando la cuenta no tiene vehículo. Sin sesión, se pide iniciar sesión.
- **Aviso** "Tus datos se guardan solo en este dispositivo…" (FR-014 de 001): lo reemplaza "Entraste como [email]" (FR-012 de 002).
- **Red** (FR-015 de 001: ningún dato sale del dispositivo, CSP `connect-src 'none'`): lo reemplaza FR-019 de 002 (mismo origen, `connect-src 'self'`, HTTPS).
- **Error al guardar** (FR-016 y CL23 de 001): lo reemplaza FR-018 de 002.
- **Dejan de aplicar**: CA10, CA22, CL11 y CL13 de 001. CL25 de 001 se reemplaza por CL25 de 002.
- **Criterios de éxito**: SC-002 de 001 (libreta en menos de 10 s) → SC-003 de 002 (menos de 3 s). SC-003 de 001 → SC-005 y SC-006. SC-004 de 001 → SC-008.
- **Fuera de alcance de 001 que entra en 002**: cuentas, sincronización entre dispositivos y recuperación de los datos.
- **Tareas**: T097 de 001 se reemplaza por la verificación de FR-019. T096, T098, T099 y T100 de 001 pasan a las verificaciones manuales de 002.
- **Siguen vigentes**: FR-017 de 001 (dos pestañas), CL24 de 001 (sin conexión) y `001-libreta-services/contracts/libreta-pdf.md`.

### 001 -> 003

003 mantiene todo lo de 001 dentro de cada vehículo: los services, su orden, la libreta, RN1–RN7 de 001 y sus textos. El detalle está en "Cambios sobre v1 y v2" de la spec 003. Lo que cambia:

- **Vehículo** (FR-001 y FR-002 de 001): de uno solo a hasta 20 por cuenta (FR-001 a FR-003 y RN1 de 003). Ya no se pide la patente: el vehículo se agrega desde "Mis vehículos".
- **Corregir la patente** (FR-003 de 001): sigue, pero no se puede corregir a la patente de otro vehículo de la cuenta (RN2 de 003).
- **Eliminar el vehículo** (FR-004 de 001): sigue, pero al confirmar se vuelve a "Mis vehículos" y los demás vehículos no cambian (FR-008 de 003).
- **Criterios**: CA1 y CA18 de 001 se reemplazan por CA1 y CA13 de 003. Deja de aplicar el escenario 6 de la User Story 1 de 001 (no hay forma de agregar otro vehículo).
- **Pantallas**: la pantalla Agregar vehículo reemplaza la de la patente ("Ingresá la patente de tu vehículo"). La pantalla principal pasa a ser la pantalla de cada vehículo.
- **Siguen vigentes**: la libreta (RN7 de 001 y `001-libreta-services/contracts/libreta-pdf.md`), ahora con los services de un solo vehículo.

### 002 -> 003

003 mantiene las cuentas, las sesiones, los enlaces, las copias, el registro de actividad y RN7 de 002 dentro de cada vehículo. El detalle está en "Cambios sobre v1 y v2" de la spec 003. Lo que cambia:

- **Entrada** (FR-007, FR-015 y RN10 de 002): después de iniciar sesión o de confirmar el email, y al abrir Guantera con la sesión iniciada, siempre se va a "Mis vehículos". CA2 de 002 se reemplaza por CA2 de 003.
- **Datos de la cuenta** (FR-004, FR-006 y FR-012 de 002): "Entraste como [email]", Cerrar sesión y Eliminar cuenta quedan solo en "Mis vehículos".
- **No encontrado** (FR-016 y CL7 de 002): vale también para la dirección de un vehículo. El botón Ir al inicio pasa a ser Volver a Mis vehículos.
- **Dos dispositivos** (RN7 y CL22 de 002): si el vehículo se eliminó desde otro dispositivo, se vuelve a "Mis vehículos" en lugar de pedir la patente. La misma patente se agrega una sola vez, y dos patentes distintas se agregan las dos (RN5 de 003).
- **Eliminar la cuenta** (RN9 de 002): borra todos los vehículos y cambia el texto de la confirmación.
- **Rendimiento** (RN8 y SC-003 de 002): se suma "Mis vehículos" (RN4 de 003), y la lista de services se mide desde que se toca el vehículo. En la prueba de 1.000 dueños, la mitad de las cuentas tiene 1 vehículo con 1 service y la otra mitad, 20 vehículos con 100 services. Las cuentas con 1 vehículo, además, agregan y eliminan un vehículo en cada vuelta.
- **Datos existentes**: el vehículo de cada cuenta de 002 pasa a ser el primero de "Mis vehículos", con todos sus services.
- **Contratos de 002** (implementados en 003): `GET /api/me` trae la lista de vehículos con su cantidad de services, sin los services; se suma `GET /api/vehicles/:vehicleId`; `POST /api/vehicles` agrega un vehículo en lugar de reemplazar el que había, con `requestId`; y se suman los errores `plateTaken` y `vehicleLimitReached`. Las rutas del client pasan a `#/vehiculos/:vehicleId/…`. El detalle está en `contracts/api.md` y `contracts/ui.md` de 003.
- **Fuera de alcance de 002 que entra en 003**: más de un vehículo por cuenta.
- **Tareas**: T159, T167–T177 y las comprobaciones de T178 y T179 de 002 pasan a las verificaciones de 003. La prueba de carga (T171) usa el perfil nuevo.

### 001 -> 004

004 mantiene los services, sus datos y sus reglas, su orden y el contenido de la libreta. El detalle está en "Cambios sobre v1, v2 y v3" de la spec 004. Lo que cambia:

- **Buscar o filtrar services** (fuera de alcance de 001): entra con la búsqueda en "Qué se hizo" y el filtro por año (FR-010 a FR-013 y RN13–RN15 de 004).
- **Fecha** (RN2 de 001): al cargar un service arranca con la fecha de hoy. En el celular y en la tablet se elige en el calendario del dispositivo, sin teclado, y en la computadora se escribe como hoy. Siempre se ve como DD/MM/AAAA. Siguen la pista "DD/MM/AAAA" y los mensajes.
- **Libreta** (RN7 de 001 y `001-libreta-services/contracts/libreta-pdf.md`): Inter y Barlow Semi Condensed incluidas en el PDF, títulos en azul patente y la patente de la portada como chapa, con su franja azul. No cambian el contenido, el tamaño ni el nombre del archivo. El plan de 004 ya actualizó el contrato, que dice qué es de v1 y qué de 004.
- **Descargar sin services** (FR-012 de 001): sin services, el botón Descargar libreta no aparece.
- **Formulario de service** (FR-007 de 001): pasa a ser una ventana sobre la pantalla del vehículo.
- **Textos**: "Armando la libreta…" pasa a "Preparando libreta…", Cargar service a "Agregar service", y cambian las confirmaciones para eliminar un service y el vehículo (RN8 de 004).

### 002 -> 004

004 mantiene las cuentas, las sesiones, las contraseñas, los emails, las copias, el registro de actividad y FR-019 de 002. El detalle está en "Cambios sobre v1, v2 y v3" de la spec 004. Lo que cambia:

- **"Entraste como [email]"** (FR-012 de 002): lo reemplaza el email solo, en el encabezado y solo en la computadora. Cerrar sesión pasa al encabezado de todas las pantallas con sesión.
- **Pantallas sin sesión**: una tarjeta centrada con "Guantera" y "Tu libreta de services, siempre a mano.", con el contenido de 002.
- **Enlaces que ya no sirven** (RN4 y RN10 de 002): pantalla "Este enlace ya no sirve", con el botón "Pedir un enlace nuevo" (recuperación) o "Iniciar sesión" (confirmación).
- **Esperas y carga** (FR-018 y FR-025 de 002): "Creando la cuenta…" pasa a "Creando cuenta…"; "Cargando…" pasa a tarjetas grises, y el lector de pantalla lo sigue anunciando; "No se pudo cargar." es un estado con Reintentar. El botón Guardar de Creá una contraseña nueva pasa a "Guardar contraseña".
- **Eliminar la cuenta** (RN9 de 002): ventana "Eliminar tu cuenta" con el texto nuevo. El resto de RN9 de 002 sigue igual.
- **Privacidad** (FR-019 de 002): sigue. Las tipografías las entrega Guantera misma, no un servicio de otra empresa (FR-021 de 004).

### 003 -> 004

004 mantiene los vehículos, sus reglas, sus direcciones y los cambios desde dos dispositivos. El detalle está en "Cambios sobre v1, v2 y v3" de la spec 004. Lo que cambia:

- **"Mis vehículos"** (RN3, FR-009 y CA4 de 003): cada vehículo es una tarjeta con la chapa, la cantidad y el último service (RN7, RN12 y CA21 de 004), con 1, 2 o 3 tarjetas por fila según el ancho. "Eliminar cuenta" va al final. Reemplaza la aclaración de 003 que ponía "Entraste como [email]", Cerrar sesión y Eliminar cuenta arriba.
- **Pantalla del vehículo** (FR-004 y FR-005 de 003): sigue el orden de FR-004 de 004, y "← Mis vehículos" reemplaza a Volver a Mis vehículos. Es un enlace a `#/` y no Atrás del historial: R9 del research de 004 cambia R9 del de 003 para corregir el bug de los dos toques.
- **Ventanas** (FR-002 de 003 y R9 de su research): Agregar vehículo, Corregir patente, el formulario de service y Eliminar cuenta pasan a ser ventanas, cada una con su dirección.
- **Mensajes**: eliminar un vehículo muestra el aviso "Vehículo eliminado." en lugar de "sin ningún mensaje" (FR-008 de 003). "No encontramos lo que buscás." suma "Puede que se haya eliminado." y el botón pasa a "Ir a Mis vehículos". "Llegaste al máximo de 20 vehículos." y "Este vehículo fue eliminado desde otro dispositivo." siguen fijos en la pantalla.
- **Rendimiento** (RN4 de 003): los mismos tiempos y el mismo perfil de la prueba de 1.000 dueños, con el último service en "Mis vehículos" (RN17 de 004).
- **Tareas**: T077–T089, T069 y el bug de T076 pasan a 004. El bug se corrige con FR-018 de 004.

### 002 -> 005

005 mantiene las cuentas, las sesiones, la recuperación de la contraseña y los textos de 002. Lo que cambia:

- **Campo Email** (decisión de v2 para los gestores de contraseñas): en iniciar sesión, crear cuenta y recuperar la contraseña pasa a ser un campo de texto con el teclado de email, marcado como nombre de usuario, sin mayúscula automática ni corrector (Clarifications de 005). Los gestores siguen guardando el email junto con la contraseña. Lo que se acepta y los mensajes no cambian.
- **Rendimiento** (RN8 de v2): los tiempos de guardar, editar y eliminar un service cuentan también la página al día con la que se cierra la ventana (RN5 y RN8 de 005).

### 003 -> 005

005 mantiene los vehículos, su orden, sus reglas, sus direcciones y los cambios desde dos dispositivos. El detalle está en "Cambios sobre v1, v2, v3 y v4" de la spec 005. Lo que cambia:

- **"Mis vehículos"** (RN3 de v3): muestra 12 vehículos por página, en el orden en que se agregaron, con el paginador de RN1 de 005. Cada página se pide al mostrarla, y al entrar siempre se ve la página 1.
- **Agregar un vehículo** (FR-002 de v3): sigue abriendo la pantalla del vehículo nuevo. Al volver se ve la página 1, y el vehículo nuevo queda en la última.
- **Vehículo eliminado desde otro dispositivo** (RN5 de v3): "Este vehículo fue eliminado desde otro dispositivo." también aparece al cambiar de página, buscar o elegir un año en ese vehículo.
- **Rendimiento** (RN4 de v3): los tiempos no cambian, y se suma cambiar de página en "Mis vehículos" (RN8 de 005). En la prueba de 1.000 dueños, uno de los 20 vehículos de las cuentas grandes tiene 1.000 services, y cada vuelta pasa de página, busca y filtra.

### 004 -> 005

005 mantiene el sistema visual, lo que encuentran la búsqueda y el filtro, el último service, las ventanas, los avisos y la libreta. El detalle está en "Cambios sobre v1, v2, v3 y v4" de la spec 005. Lo que cambia:

- **Pantalla del vehículo** (FR-004 de v4): los services van de a 10 por página, con el paginador debajo. La cantidad, el último service, las opciones del filtro y el contador siguen saliendo de todos los services.
- **Búsqueda y filtro** (RN13 a RN15 de v4): buscan en todos los services y muestran los resultados de a 10 por página. Los resultados se piden cuando se deja de escribir por un momento, en lugar de con cada letra.
- **Carga** (FR-015 y RN9 de v4): las tarjetas grises también aparecen en la lista cada vez que espera una página, y "No se pudo cargar.", cuando no la recibe, con "Reintentar" para esa página.
- **Rendimiento** (RN17 de v4): la búsqueda y el filtro pasan de 100 a 1.000 services, y se suman la primera página y el cambio de página (RN8 de 005).
- **Tareas**: T090–T116 (con T077–T089 de 003 y las de 002), la comprobación de los 48 px con pantalla táctil en el celular real, T069 y la decisión sobre `autocomplete="username"` pasan a 005.

## Fuera de alcance acumulado (todavía no)

Lo que todavía no construye ninguna spec. Entre corchetes, las specs que lo dejaron afuera.

- Pagos y planes. [001, 002, 003]
- Más de 20 vehículos por cuenta. [003]
- Ponerle un nombre o apodo a un vehículo. [003]
- Ordenar, buscar o filtrar vehículos. [003, 004]
- Un selector para pasar de un vehículo a otro sin volver a "Mis vehículos". [003]
- Recordar al iniciar sesión cuál fue el último vehículo que se vio. [003]
- Mover un service de un vehículo a otro. [003]
- Descargar una libreta con varios vehículos juntos. [003]
- Compartir un vehículo con otra cuenta. [003]
- Usar Guantera sin conexión a internet. [001, 002]
- Usar Guantera sin cuenta. [002]
- Iniciar sesión con Google, Facebook u otros servicios. [002]
- Verificación en dos pasos. [002]
- Cambiar el email de la cuenta. [002]
- Cambiar la contraseña sin usar la recuperación por email. [002]
- Ver o cerrar las sesiones de otros dispositivos, salvo al crear una contraseña nueva o al eliminar la cuenta. [002]
- Pedir datos personales además del email, como nombre, DNI o teléfono. [002]
- Pasar a la cuenta los datos guardados con v1 en el dispositivo. [002]
- Transferir el historial de una patente a otra cuenta. [002]
- Ver los cambios de otro dispositivo sin actualizar la pantalla. [002]
- Una página de privacidad o de términos y condiciones (solo está la línea de FR-011 de 002). [002]
- Avisar por email de un inicio de sesión nuevo o de un cambio de contraseña. [002]
- Límite de pedidos por IP, pantalla de administración y emails en HTML (los dejó afuera el plan de 002). [002]
- Importar datos, incluso desde una libreta descargada de Guantera. [001]
- Datos del vehículo además de la patente: tipo, marca, modelo, año o color. [001, 003, 004]
- Datos del service además de fecha, kilometraje, qué se hizo y costo: taller, mecánico, repuestos, fotos o tickets. [001]
- Recordatorios o avisos del próximo service. [001]
- Totales, estadísticas o gráficos, también totales o comparaciones entre vehículos. [001, 003]
- Buscar en otros datos del service además de "Qué se hizo": fecha, kilometraje o costo. [004]
- Filtrar los services por rango de fechas, kilometraje o costo. [004]
- Ordenar los services de otra forma. [004]
- Recordar la búsqueda o el filtro. [004]
- Números de página para saltar a una página puntual, o botones de primera y última página. [005]
- Elegir cuántos vehículos o services se ven por página. [005]
- Desplazamiento infinito o botón "Cargar más". [005]
- Recordar la página al volver a una pantalla o al actualizar. [005]
- Paginar la libreta. [005]
- Paginar otras listas además de "Mis vehículos" y los services. [005]
- Descargar una libreta solo con los services filtrados. [004]
- Cambiar el contenido de la libreta. [004, 005]
- Modo oscuro, elegir colores o temas. [004]
- Logo, ilustraciones o fotos: "Guantera" se muestra solo como texto. [004]
- Elementos 3D, parallax, sonidos o animaciones decorativas. [004]
- Compartir la libreta desde la app. [001]
- Verificar la patente en un registro oficial. [001]
- Otros idiomas o monedas. [001]
- Accesibilidad de la libreta PDF. [001]

### Ya salieron de la lista

- Cuentas, registro, inicio de sesión y contraseñas: estaban fuera en 001 y entraron en 002.
- Sincronizar los datos entre dispositivos o navegadores: fuera en 001, entró en 002.
- Recuperar los datos si se borran: fuera en 001, entró en 002 (los datos viven en la cuenta, con copias diarias).
- Verificar el email al crear la cuenta: estaba fuera en la descripción de 002 y entró en su clarify (RN10).
- Más de un vehículo por cuenta: estaba fuera en 001 y 002 y entra en 003, con un máximo de 20.
- Buscar o filtrar services: estaba fuera en 001 y entra en 004, con la búsqueda en "Qué se hizo" y el filtro por año.
