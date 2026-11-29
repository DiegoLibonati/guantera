# Feature Specification: Guantera v2 — Cuentas y datos en todos los dispositivos

**Feature Branch**: `002-cuentas-sincronizacion`

**Created**: 2026-11-28

**Status**: Approved

**Input**: User description: "Especificación: Guantera v2. El dueño crea una cuenta con su email y una contraseña, y su vehículo y sus services quedan guardados en la cuenta. Así los ve desde cualquier dispositivo y no los pierde si cambia de celular. Incluye objetivo, usuarios, HU1–HU5, RF1–RF9, RN1–RN9, CA1–CA19, CL1–CL10, los cambios sobre v1 y lo que queda fuera de alcance."

**Base**: esta spec cambia [Guantera v1](../001-libreta-services/spec.md). Todo lo de v1 sigue vigente salvo lo que indica la sección [Cambios sobre v1](#cambios-sobre-v1). Para no confundir las dos numeraciones, las referencias a v1 dicen siempre "de v1" (por ejemplo, "CA19 de v1"). Sin esa aclaración, el número es de esta spec.

## Clarifications

### Session 2026-11-28

- Q: ¿Cómo se miden los tiempos de RN8? (En v1, SC-002 pedía la libreta de 100 services en menos de 10 s en el celular de referencia.) → A: La prueba de 1.000 dueños mide cuánto tarda Guantera en responder, sin contar la red ni el celular del dueño. El 95 % de cada acción tiene que cumplir su tiempo, sin errores. CA16 se mide aparte en el celular de referencia con 4G, desde que se toca hasta que se ve el resultado. Sus 3 s reemplazan los 10 s de SC-002 de v1.
- Q: Si Guantera tiene una falla, ¿cuánto se puede perder? ¿Y cuánto pueden quedar en las copias de seguridad los datos de una cuenta eliminada? → A: Se hace una copia por día y se guarda 30 días. Ante una falla se pierde como máximo lo guardado en las últimas 24 horas. Los datos de una cuenta eliminada desaparecen de las copias en 30 días como máximo. Mientras tanto nadie los ve, y si se restaura una copia, esa cuenta no vuelve. Queda en RN11.
- Q: RF11 de v1 se reemplaza, pero CA19 de v1 pide el aviso "Tus datos se guardan solo en este dispositivo…". ¿Qué se muestra en su lugar? → A: El email de la cuenta: "Entraste como ana@mail.com", en la pantalla de la patente y en la principal. Además, el email tiene que ser único y verificarse.
- Q: La descripción dejaba "Verificar el email al crear la cuenta" fuera de alcance. ¿Cómo se verifica? → A: Antes de entrar. Al crear la cuenta llega el email "Confirmá tu email de Guantera" con un enlace que sirve una sola vez y vence a las 24 horas. Hasta tocarlo no se entra, y se puede pedir otro enlace. Una cuenta sin confirmar no tiene datos, así que no ocupa el email: otra cuenta creada con ese email la reemplaza. CA2 cambia: la patente se pide después de confirmar. Verificar el email sale de "Fuera de alcance" y queda en RN10.
- Q: ¿Qué pasa con los datos de v1 que quedan en el navegador? → A: v1 no está en producción, así que nadie tiene datos de v1. v2 no los lee ni los muestra (CL10).
- Q: La ley argentina de datos personales (25.326) pide informar para qué se usa un dato personal como el email. ¿Qué muestra Guantera? → A: Una línea debajo del botón Crear cuenta: "Usamos tu email solo para tu cuenta y para mandarte los enlaces de Guantera. Podés eliminar tu cuenta cuando quieras."
- Q: ¿Se aceptan los supuestos propuestos (contraseña, bloqueo, recuperación, sesión cerrada desde otro dispositivo, cerrar sesión, eliminar la cuenta, cambios desde dos dispositivos, mensaje sin conexión, FR-015 de v1, cuentas sin vencimiento, pantalla de inicio, textos nuevos y tareas manuales de v1)? → A: Sí, todos. Quedan en las reglas de negocio, los casos límite y la sección Assumptions.
- Q: (durante `/speckit-clarify`) En la prueba de 1.000 dueños, ¿cada cuánto hace una acción cada dueño simulado? → A: Cada 30 segundos, unas 33 acciones por segundo en total. Queda en Assumptions.
- Q: (durante `/speckit-clarify`) ¿Cuánto tiempo por mes puede estar Guantera fuera de servicio? → A: Tiene que estar disponible el 99,5 % de cada mes, mantenimientos incluidos: como máximo unas 3 horas y media sin servicio. Se mide con un control externo que prueba Guantera cada minuto. Queda en FR-023 y SC-010.
- Q: (durante `/speckit-clarify`) ¿Cuántos emails de confirmación o de recuperación puede mandar Guantera a un mismo email? → A: Como máximo 1 por minuto y 5 por hora, sumando los dos tipos. Al crear la cuenta o al reenviar la confirmación, si se pasa el límite, aparece "Esperá unos minutos para pedir otro enlace." En la recuperación se muestra el mensaje de siempre y no se envía nada. Queda en RN12. _(Cambiado en la Fase 11, T180: cada tipo tiene su propio límite, porque una recuperación pedida en el minuto siguiente a la confirmación no mandaba nada.)_
- Q: (durante `/speckit-clarify`) ¿Guantera puede guardar un registro de actividad con el email y la dirección IP, y por cuánto tiempo? → A: Sí. Guarda qué pasó y cuándo, con el email y la IP, y cada entrada se borra sola a los 30 días, el mismo plazo que las copias. Nunca guarda contraseñas, enlaces ni el contenido de los services. Queda en RN13, FR-024 y SC-011.
- Q: (durante `/speckit-clarify`) ¿Qué ve el dueño mientras Guantera guarda algo, inicia sesión o manda un enlace? → A: Como con la libreta en v1: el botón muestra lo que está pasando ("Guardando…", "Entrando…", "Enviando…", "Eliminando…") y no se puede volver a tocar hasta que termina. Un doble toque nunca carga dos services. Queda en FR-025, CL32 y "Textos de la interfaz".
- Q: (durante `/speckit-plan`) En v2, Descargar libreta trae los services de la cuenta (RN7), así que puede fallar sin conexión. ¿Qué se muestra? → A: "No se pudo descargar la libreta. Revisá tu conexión e intentá de nuevo." al lado del botón, que se vuelve a habilitar. Queda en FR-018, CL33 y "Textos de la interfaz".
- Q: (durante `/speckit-analyze`) ¿Desde cuándo se mide la lista en el celular? → A: Desde que se toca el ícono o el enlace de Guantera, con Guantera ya abierta antes en ese celular. Queda en RN8 y SC-003.

## User Scenarios & Testing _(mandatory)_

### Contexto y usuarios

En Guantera v1 los datos quedan guardados en un solo dispositivo. Si el dueño borra los datos del navegador, cambia de celular o se le rompe, pierde todo su historial. Además, lo que carga en el celular no lo ve en la computadora. Guantera v2 agrega cuentas: el vehículo y los services quedan guardados en la cuenta, se ven desde cualquier dispositivo y no se pierden al cambiar de celular.

- **Dueño del vehículo**: el mismo de v1. Usa Guantera desde el celular o la computadora y no sabe nada de tecnología. Tiene un email y sabe abrir un enlace que le llega por email. Puede tener Guantera abierta en el celular y en la computadora al mismo tiempo.
- **Quien recibe la libreta**: el mismo de v1. No usa Guantera: solo abre el PDF.

Usos reales:

- Sale del taller, carga el service desde el celular y a la noche lo ve desde la computadora.
- Se le rompe el celular. Entra desde uno nuevo con su email y su contraseña, y la libreta está intacta.
- Vende el auto. El comprador crea su propia cuenta con la misma patente y empieza su libreta de cero.

### User Story 1 - Crear una cuenta y confirmar el email (Priority: P1)

(HU1) El dueño crea una cuenta con su email y una contraseña, confirma el email con el enlace que le llega y entra a Guantera, que le pide la patente.

**Why this priority**: Sin cuenta no se puede usar Guantera v2. Es la puerta de entrada a todo lo demás.

**Independent Test**: Desde un navegador sin sesión, crear cuentas con emails y contraseñas válidos e inválidos, confirmar el email con el enlace y comprobar que se entra y se pide la patente.

**Acceptance Scenarios**:

1. **Dado** que no hay una sesión iniciada, **cuando** se abre Guantera, **entonces** se ve la pantalla Iniciá sesión, con los enlaces "Crear una cuenta" y "Me olvidé la contraseña", y no se puede llegar a ninguna pantalla con datos. _(CA1)_
2. **Dado** la pantalla Creá tu cuenta, **cuando** se crea una cuenta con "ana@mail.com" y "auto1234", **entonces** se ve "Te enviamos un enlace a ana@mail.com. Tocalo para entrar a Guantera. Si no lo ves, revisá el correo no deseado." y a ana@mail.com llega un email con el asunto "Confirmá tu email de Guantera". _(CA2, RN10)_
3. **Dado** ese email, **cuando** el dueño toca el enlace, **entonces** entra a Guantera, se le pide la patente y ve "Entraste como ana@mail.com". _(CA2)_
4. **Dado** la pantalla Creá tu cuenta, **cuando** la contraseña es "auto123", **entonces** aparece "La contraseña tiene que tener al menos 8 caracteres." y la cuenta no se crea. _(CA3)_
5. **Dado** la pantalla Creá tu cuenta, **cuando** el email es "ana@mail", **entonces** aparece "El email no es válido." y la cuenta no se crea. _(RN1)_
6. **Dado** la pantalla Creá tu cuenta con el email y la contraseña vacíos, **cuando** se toca Crear cuenta, **entonces** aparecen a la vez "Ingresá tu email." y "Ingresá tu contraseña.", cada uno al lado de su campo.
7. **Dado** la pantalla Creá tu cuenta, **cuando** la contraseña tiene 65 caracteres, **entonces** aparece "La contraseña puede tener hasta 64 caracteres." y la cuenta no se crea. Con 64 caracteres, se crea. _(RN2)_
8. **Dado** que existe la cuenta confirmada ana@mail.com, **cuando** se crea una cuenta con "Ana@Mail.com" o con " ana@mail.com ", **entonces** aparece "Ya existe una cuenta con ese email." y no se crea. _(CA4, CL1)_
9. **Dado** una cuenta sin confirmar, **cuando** se inicia sesión con su email y la contraseña correcta, **entonces** no se entra y se ve "Todavía no confirmaste tu email. Revisá el enlace que te mandamos a ana@mail.com o pedí uno nuevo." con el botón Reenviar el enlace. _(RN10)_
10. **Dado** una cuenta sin confirmar, **cuando** el dueño toca Reenviar el enlace, **entonces** se ve "Te enviamos un enlace nuevo a ana@mail.com." y llega otro email. El enlace anterior muestra "El enlace venció. Pedí uno nuevo." y no deja entrar. _(RN10)_
11. **Dado** una cuenta creada el 01/12/2026 a las 10:00, **cuando** se toca su enlace de confirmación el 02/12/2026 a las 10:01, **entonces** aparece "El enlace venció. Pedí uno nuevo." y no se entra. _(RN10)_
12. **Dado** una cuenta sin confirmar con ana@mail.com, **cuando** alguien crea una cuenta con ana@mail.com y otra contraseña, **entonces** la cuenta nueva reemplaza a la anterior y el enlace anterior deja de funcionar. _(RN10, CL13)_
13. **Dado** la pantalla Creá tu cuenta, **cuando** se mira debajo del botón Crear cuenta, **entonces** dice "Usamos tu email solo para tu cuenta y para mandarte los enlaces de Guantera. Podés eliminar tu cuenta cuando quieras." _(FR-011)_
14. **Dado** una cuenta sin confirmar a la que se le mandó un email hace menos de un minuto, **cuando** se toca Reenviar el enlace, **entonces** aparece "Esperá unos minutos para pedir otro enlace." y no llega ningún email nuevo. _(RN12)_

---

### User Story 2 - Iniciar sesión y ver la misma libreta en cualquier dispositivo (Priority: P1)

(HU2) El dueño inicia sesión desde cualquier dispositivo y ve su vehículo y sus services. Lo que carga en el celular lo ve en la computadora después de actualizar la pantalla.

**Why this priority**: Es el objetivo de v2: que los datos no dependan de un dispositivo. Junto con la User Story 1 forma el producto mínimo.

**Independent Test**: Con una cuenta confirmada, iniciar sesión en un celular y en una computadora, cargar un service en uno y verlo en el otro. Probar contraseñas incorrectas y el bloqueo. Con dos cuentas, comprobar que ninguna ve los datos de la otra.

**Acceptance Scenarios**:

1. **Dado** una cuenta con la patente AB 123 CD y 3 services, **cuando** se inicia sesión desde un dispositivo que nunca se usó, **entonces** se ven la patente y los 3 services, y la libreta descargada tiene el mismo contenido que la del otro dispositivo. _(RF7, CA21 de v1)_
2. **Dado** el celular y la computadora con la misma cuenta, **cuando** se carga un service en el celular y se actualiza la pantalla en la computadora, **entonces** el service aparece en la computadora. _(CA5)_
3. **Dado** ese mismo caso, **cuando** la computadora no actualiza la pantalla, **entonces** el service no aparece solo. _(RF8)_
4. **Dado** la pantalla Iniciá sesión, **cuando** se ingresa ana@mail.com con una contraseña incorrecta, o un email que no tiene cuenta, **entonces** aparece "Email o contraseña incorrectos." y no se entra. _(CA7, RN3)_
5. **Dado** 5 intentos fallidos seguidos en la cuenta ana@mail.com, hechos a las 10:00, **cuando** a las 10:05 se intenta otra vez con la contraseña correcta, **entonces** aparece "Demasiados intentos. Probá de nuevo en 15 minutos." y no se entra. A las 10:16, con la contraseña correcta, se entra. _(CA8, RN3)_
6. **Dado** dos cuentas distintas, **cuando** cada una mira su pantalla principal y descarga su libreta, **entonces** ninguna ve el vehículo ni los services de la otra. _(CA6)_
7. **Dado** la cuenta de Ana con AB 123 CD y 5 services, **cuando** Juan registra AB 123 CD en su cuenta, **entonces** Juan ve "Todavía no cargaste ningún service." y Ana sigue viendo sus 5 services. _(CA14, RN6)_
8. **Dado** una sesión iniciada, **cuando** se abre la dirección de un service de otra cuenta o de un service que no existe, **entonces** se ve "No encontramos lo que buscás." y ningún dato. _(CL7)_
9. **Dado** una sesión iniciada, **cuando** se cierra el navegador y se vuelve a abrir Guantera, **entonces** la sesión sigue abierta y se ven los datos de la cuenta. _(RN5)_
10. **Dado** una sesión en la que no se entró durante 30 días, **cuando** se abre Guantera, **entonces** se pide iniciar sesión, y después de iniciarla están la patente y todos los services. _(CL8, RN5)_
11. **Dado** una sesión iniciada con un vehículo registrado, **cuando** se muestra la pantalla principal, **entonces** se ven la patente, la opción de cargar un service y "Entraste como ana@mail.com", en lugar del aviso de v1. _(CA19 de v1, FR-012)_
12. **Dado** una sesión iniciada, **cuando** se registra la patente y se cargan, editan y eliminan services y se descarga la libreta, **entonces** se cumplen todos los criterios de v1 que siguen vigentes. _(CA19)_
13. **Dado** el formulario de un service con datos escritos, **cuando** se pierde la conexión y se toca Guardar, **entonces** aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", el service no se muestra como guardado y lo escrito sigue en el formulario. _(CA18, CL6)_
14. **Dado** el formulario de un service con datos válidos, **cuando** se toca Guardar dos veces seguidas, **entonces** el botón dice "Guardando…", no se puede volver a tocar y se guarda un solo service. _(FR-025, CL32)_

---

### User Story 3 - Recuperar la contraseña (Priority: P2)

(HU3) Si el dueño se olvida la contraseña, pide un enlace por email, crea una contraseña nueva y no pierde su historial.

**Why this priority**: Sin recuperación, olvidarse la contraseña sería perder el historial, que es justo lo que v2 quiere evitar. El producto mínimo funciona sin esto mientras el dueño recuerde su contraseña.

**Independent Test**: Con una cuenta confirmada, pedir la recuperación, crear una contraseña nueva con el enlace y comprobar qué contraseña funciona, qué pasa con enlaces usados, vencidos y reemplazados, y que se cierran las sesiones abiertas.

**Acceptance Scenarios**:

1. **Dado** la pantalla Recuperá tu contraseña, **cuando** se pide con ana@mail.com, **entonces** se ve "Si existe una cuenta con ese email, te enviamos un enlace para crear una contraseña nueva." y llega un email con el asunto "Recuperá tu contraseña de Guantera". _(CA9, RN4)_
2. **Dado** un email que no tiene cuenta, o una cuenta sin confirmar, **cuando** se pide la recuperación, **entonces** se ve el mismo mensaje y no se envía nada. _(CL2, CL14)_
3. **Dado** el email de recuperación, **cuando** el dueño toca el enlace y crea la contraseña "nueva1234", **entonces** va a la pantalla Iniciá sesión con "Listo. Ya podés entrar con tu contraseña nueva." Con "nueva1234" entra; con la anterior aparece "Email o contraseña incorrectos." _(CA9)_
4. **Dado** un enlace ya usado, **cuando** se toca otra vez, **entonces** aparece "El enlace venció. Pedí uno nuevo." y no se puede crear una contraseña. _(CA10)_
5. **Dado** un enlace pedido a las 10:00, **cuando** se toca a las 11:01, **entonces** aparece "El enlace venció. Pedí uno nuevo." y no se puede crear una contraseña. _(CA10, RN4)_
6. **Dado** que se pidió un enlace y después otro, **cuando** se toca el primero, **entonces** aparece "El enlace venció. Pedí uno nuevo." El segundo funciona. _(CA10, CL3)_
7. **Dado** una sesión abierta en el celular, **cuando** se crea una contraseña nueva desde la computadora, **entonces** la próxima acción en el celular lleva a la pantalla Iniciá sesión con "Tu sesión se cerró. Iniciá sesión de nuevo." _(CA11, RN4)_
8. **Dado** una cuenta bloqueada por RN3, **cuando** el dueño crea una contraseña nueva con el enlace, **entonces** puede entrar enseguida con la contraseña nueva. _(RN3)_
9. **Dado** la pantalla Creá una contraseña nueva, **cuando** se ingresa "auto123", **entonces** aparece "La contraseña tiene que tener al menos 8 caracteres." y no se guarda. _(RN2)_

---

### User Story 4 - Cerrar sesión (Priority: P2)

(HU4) El dueño cierra la sesión en el dispositivo que está usando, para que nadie vea sus datos en un dispositivo compartido. Los demás dispositivos siguen con la sesión abierta.

**Why this priority**: Protege los datos en dispositivos compartidos. Se usa poco y no impide usar Guantera.

**Independent Test**: Con la sesión abierta en dos dispositivos, cerrarla en uno y comprobar que el otro sigue y que en el primero no se ven datos, tampoco con el botón Atrás del navegador.

**Acceptance Scenarios**:

1. **Dado** la sesión abierta en el celular y en la computadora, **cuando** se toca Cerrar sesión en la computadora, **entonces** la computadora muestra la pantalla Iniciá sesión y el celular sigue con la sesión abierta. _(CA12, RN5)_
2. **Dado** que se cerró la sesión, **cuando** se toca Atrás en el navegador, **entonces** no se ve la patente ni ningún service. _(RN5)_
3. **Dado** la pantalla de la patente o la pantalla principal, **cuando** se toca Cerrar sesión, **entonces** la sesión se cierra sin pedir confirmación. _(RF3)_

---

### User Story 5 - Eliminar la cuenta (Priority: P3)

(HU5) El dueño elimina su cuenta, confirmando con su contraseña, para que no quede ningún dato suyo en Guantera.

**Why this priority**: Cumple con el dueño que se va y con el respeto por sus datos. Se usa poco.

**Independent Test**: Con una cuenta con vehículo y services, eliminarla, comprobar que no se puede entrar con ella y crear una cuenta nueva con el mismo email.

**Acceptance Scenarios**:

1. **Dado** una sesión iniciada, **cuando** se toca Eliminar cuenta, **entonces** se ve "¿Eliminar tu cuenta? Se borran tu email, el vehículo y todos sus services. No se puede deshacer. Si querés una copia, descargá la libreta antes.", el campo Contraseña y los botones Eliminar cuenta y Cancelar. _(CA13, RF5)_
2. **Dado** esa pantalla, **cuando** se toca Cancelar, **entonces** no cambia nada.
3. **Dado** esa pantalla, **cuando** se ingresa una contraseña incorrecta y se toca Eliminar cuenta, **entonces** aparece "La contraseña es incorrecta." y la cuenta sigue. _(RN9)_
4. **Dado** esa pantalla, **cuando** se ingresa la contraseña correcta y se toca Eliminar cuenta, **entonces** se va a la pantalla Iniciá sesión con "Tu cuenta fue eliminada." Con esa cuenta aparece "Email o contraseña incorrectos." _(CA13, RN9)_
5. **Dado** una cuenta eliminada, **cuando** se crea una cuenta nueva con el mismo email y se confirma, **entonces** se pide la patente y no hay ningún service. _(CA13, RN9)_
6. **Dado** una cuenta abierta en otro dispositivo, **cuando** se elimina, **entonces** la próxima acción en ese dispositivo lleva a la pantalla Iniciá sesión. _(CL9, RN9)_

---

### User Story 6 - Usar Guantera en dos dispositivos a la vez (Priority: P2)

(RN7) El dueño tiene Guantera abierta en el celular y en la computadora, y hace cambios en los dos. Ningún service se pierde sin aviso.

**Why this priority**: El dueño puede tener Guantera abierta en dos dispositivos (Usuarios). Sin reglas claras, un cambio en uno podría borrar el del otro.

**Independent Test**: Con la misma cuenta en dos dispositivos, cargar, editar y eliminar a la vez, y revisar qué queda después de actualizar la pantalla.

**Acceptance Scenarios**:

1. **Dado** la misma cuenta en el celular y en la computadora, **cuando** se carga un service en cada uno al mismo tiempo, **entonces** después de actualizar la pantalla aparecen los dos en ambos dispositivos. _(CA15)_
2. **Dado** un service a 45.000 km abierto para editar en los dos, **cuando** el celular guarda 46.000 km y después la computadora guarda 47.000 km, **entonces** después de actualizar la pantalla los dos muestran 47.000 km. _(CL4)_
3. **Dado** un service abierto para editar en la computadora, **cuando** se elimina desde el celular y después la computadora toca Guardar, **entonces** aparece "Este service fue eliminado desde otro dispositivo.", no se guarda y la computadora vuelve a la lista, ya sin ese service. _(CL5)_
4. **Dado** que se eliminó el vehículo desde el celular, **cuando** la computadora intenta guardar un service, **entonces** aparece "Este vehículo fue eliminado desde otro dispositivo." y se pide la patente. _(RN7)_
5. **Dado** un service eliminado desde el celular, **cuando** la computadora, sin actualizar, lo elimina también, **entonces** desaparece de la lista sin ningún mensaje de error. _(RN7)_
6. **Dado** un service cargado en el celular, **cuando** la computadora descarga la libreta sin actualizar la pantalla, **entonces** la libreta incluye ese service. _(RN7)_

---

### Edge Cases

Los casos CL1 a CL10 son los de la descripción. Del CL11 en adelante salen de las aclaraciones y los supuestos aceptados.

- **CL1** — Email con mayúsculas o espacios al principio o al final: se toma como el mismo email (RN1).
- **CL2** — Recuperación pedida con un email que no tiene cuenta: se muestra el mismo mensaje de RN4 y no se envía nada.
- **CL3** — El email de recuperación no llega: se puede pedir otro, y el anterior deja de funcionar.
- **CL4** — El mismo service editado desde dos dispositivos: queda el último que se guardó (RN7).
- **CL5** — Se edita un service que se eliminó desde otro dispositivo: aparece "Este service fue eliminado desde otro dispositivo." y no se guarda (RN7).
- **CL6** — Se pierde la conexión al guardar: aparece "No se pudo guardar. Revisá tu conexión e intentá de nuevo." y lo escrito no se borra (CA18).
- **CL7** — Se abre una dirección que lleva a datos de otra cuenta: se ve "No encontramos lo que buscás." y ningún dato.
- **CL8** — La sesión vence: se pide iniciar sesión de nuevo y no se pierde nada de lo guardado.
- **CL9** — Se elimina la cuenta mientras está abierta en otro dispositivo: en ese dispositivo, la próxima acción lleva a la pantalla Iniciá sesión.
- **CL10** — Datos de v1 guardados en el dispositivo: no se pasan a la cuenta. v2 no los lee ni los muestra. Como v1 no llegó a producción, nadie pierde un historial por esto.
- **CL11** — El email de confirmación o de recuperación cae en el correo no deseado: Guantera no puede evitarlo. La pantalla de confirmación sugiere revisar el correo no deseado, y se puede pedir otro enlace.
- **CL12** — Email mal escrito al crear la cuenta: el email de confirmación no llega y no se puede entrar. El dueño crea la cuenta de nuevo con el email correcto. La cuenta del email mal escrito no tiene datos y se borra a los 7 días (RN10).
- **CL13** — Alguien crea una cuenta con un email que no es suyo: no puede entrar, porque no puede confirmarlo. El dueño de ese email puede crear su cuenta igual, y la suya reemplaza a la que no se confirmó (RN10).
- **CL14** — El dueño se olvida la contraseña antes de confirmar el email: la recuperación no envía nada, porque la cuenta no está confirmada. Puede crear la cuenta de nuevo con el mismo email (RN10).
- **CL15** — Un enlace se abre en otro dispositivo, por ejemplo la cuenta se creó en la computadora y el email se abrió en el celular: el enlace funciona igual. El de confirmación abre la sesión en el dispositivo donde se tocó. En el otro hay que iniciar sesión.
- **CL16** — Un enlace de confirmación ya usado se toca otra vez: aparece "El enlace venció. Pedí uno nuevo.", igual que en la recuperación. La cuenta sigue confirmada y se puede iniciar sesión.
- **CL17** — El dueño está bloqueado por RN3 y pide la recuperación: el email llega igual. Al crear la contraseña nueva, el bloqueo se levanta.
- **CL18** — 5 intentos fallidos con un email que no tiene cuenta: se comporta igual que una cuenta que existe. Desde el sexto intento aparece el mensaje de bloqueo.
- **CL19** — Contraseña con espacios, tildes o símbolos: se acepta y se respeta tal cual. "Auto1234" y "auto1234" son contraseñas distintas.
- **CL20** — Contraseña pegada o completada por el gestor de contraseñas del navegador: se acepta igual que si se escribiera.
- **CL21** — La sesión se cierra mientras el dueño escribe un service, porque se creó una contraseña nueva o se eliminó la cuenta desde otro dispositivo: al tocar Guardar, va a la pantalla Iniciá sesión con "Tu sesión se cerró. Iniciá sesión de nuevo." Lo escrito se pierde, como en CL12 de v1.
- **CL22** — La patente se registra desde dos dispositivos a la vez en una cuenta sin vehículo: queda la última que se guardó, y la cuenta sigue teniendo un solo vehículo (RF9).
- **CL23** — Se elimina un service o el vehículo que ya se había eliminado desde otro dispositivo: desaparece sin ningún mensaje de error.
- **CL24** — Guantera abierta en dos pestañas del mismo navegador: sigue valiendo FR-017 de v1. Guardar en una no borra lo guardado en la otra.
- **CL25** — El navegador borra sus datos, por ejemplo porque los borra el dueño, o Safari en iPhone o Mac después de 7 días sin abrir Guantera: solo se cierra la sesión en ese dispositivo. Después de iniciarla de nuevo, están la patente y todos los services. Reemplaza CL25 de v1.
- **CL26** — Ventana de incógnito: se puede iniciar sesión y usar Guantera. Al cerrar esa ventana se cierra la sesión, porque el navegador borra todo.
- **CL27** — La lista de services no carga por falta de conexión: aparece "No se pudo cargar. Revisá tu conexión e intentá de nuevo." con el botón Reintentar.
- **CL28** — Se restaura una copia de seguridad después de una falla: se recupera todo lo guardado hasta esa copia, y se pierde como máximo lo de las últimas 24 horas. Un service eliminado en esas 24 horas puede volver a aparecer. Una cuenta eliminada no vuelve nunca (RN11).
- **CL29** — Se toca un enlace de confirmación o de recuperación de una cuenta eliminada: aparece "El enlace venció. Pedí uno nuevo."
- **CL30** — La cuenta está bloqueada por RN3 y el dueño, con la sesión abierta en otro dispositivo, intenta eliminarla: aparece "Demasiados intentos. Probá de nuevo en 15 minutos." y la cuenta sigue.
- **CL31** — Alguien toca Reenviar el enlace o pide la recuperación muchas veces seguidas para el mismo email: se mandan como máximo 1 email por minuto y 5 por hora (RN12). En la recuperación, el mensaje no cambia.
- **CL32** — El dueño toca Guardar dos veces seguidas porque la conexión está lenta: se guarda un solo service. El botón dice "Guardando…" y no se puede volver a tocar hasta que termina (FR-025). Cargar a propósito el mismo service dos veces sigue guardando los dos, como en CL6 de v1.
- **CL33** — Se toca Descargar libreta sin conexión: aparece "No se pudo descargar la libreta. Revisá tu conexión e intentá de nuevo." al lado del botón, no se descarga nada y el botón se puede volver a tocar (FR-018).

## Requirements _(mandatory)_

### Cambios sobre v1

Todo lo de [Guantera v1](../001-libreta-services/spec.md) se mantiene igual: patente, services y libreta, sus reglas RN1 a RN7, sus textos y sus requisitos de dispositivos, idioma y accesibilidad. Solo cambia lo de esta tabla.

| En v1                                                                                 | En v2                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-001 de v1: pedir la patente la primera vez que se abre Guantera                    | Se pide la primera vez que se entra con una cuenta y cada vez que la cuenta no tiene un vehículo (FR-015). Sin sesión, se pide iniciar sesión (FR-007). CA1 de v1 se lee "Dado una cuenta sin vehículo". |
| FR-013 de v1 (RF10): datos en el navegador de cada dispositivo                        | Reemplazado por FR-013 (RF7).                                                                                                                                                                            |
| FR-014 de v1 (RF11): aviso "Tus datos se guardan solo en este dispositivo…"           | Reemplazado por FR-012: "Entraste como [email]". Donde CA19 de v1 y el escenario 3 de la User Story 3 de v1 nombran el aviso, va "Entraste como [email]".                                                |
| FR-015 de v1: ningún dato sale del dispositivo                                        | Deja de aplicar. Lo reemplaza FR-019.                                                                                                                                                                    |
| FR-016 y CL23 de v1: "No se pudo guardar en este dispositivo…"                        | Reemplazados por FR-018 (CA18).                                                                                                                                                                          |
| FR-017 de v1: dos pestañas                                                            | Sigue vigente. Entre dispositivos vale RN7.                                                                                                                                                              |
| CA10, CA22, CL11 y CL13 de v1                                                         | Dejan de aplicar.                                                                                                                                                                                        |
| CL24 de v1: sin conexión                                                              | Sigue vigente. Lo guardado está en la cuenta, así que no se pierde.                                                                                                                                      |
| CL25 de v1: el navegador borra los datos                                              | Reemplazado por CL25: solo se cierra la sesión en ese dispositivo.                                                                                                                                       |
| SC-002 de v1: libreta de 100 services en menos de 10 s                                | Reemplazado por SC-003: menos de 3 s.                                                                                                                                                                    |
| SC-003 de v1: no se pierde nada mientras el navegador no borre los datos              | Reemplazado por SC-005 y SC-006.                                                                                                                                                                         |
| SC-004 de v1: se cumplen CA1–CA19, CA21 y CA22 de v1                                  | Reemplazado por SC-008: se cumplen los criterios de v1 que siguen vigentes, es decir todos menos CA10 y CA22, con CA19 de v1 adaptado.                                                                   |
| Assumptions de v1: "No hay cuentas…" y "Si se borran los datos del navegador…"        | Reemplazados por los supuestos de esta spec.                                                                                                                                                             |
| Fuera de alcance de v1: cuentas, sincronizar entre dispositivos, recuperar los datos  | Entran en v2.                                                                                                                                                                                            |
| Tarea T097 de v1: comprobar que la página no hace ningún pedido de red (FR-015 de v1) | Se reemplaza por la verificación de FR-019. Las tareas T096, T098, T099 y T100 de v1 pasan a esta versión.                                                                                               |

### Functional Requirements

**Cuenta**

- **FR-001** _(RF1)_: El sistema debe permitir crear una cuenta pidiendo solo email (RN1) y contraseña (RN2). Al tocar Crear cuenta con uno o más datos inválidos, no debe crear la cuenta y debe mostrar a la vez todos los mensajes que correspondan, cada uno al lado de su campo.
- **FR-002** _(RN10)_: El sistema debe enviar un email de confirmación al crear la cuenta y no dejar entrar hasta que se toque el enlace. Debe permitir pedir un enlace nuevo, que invalida el anterior. Los emails de confirmación y de recuperación respetan el límite de RN12.
- **FR-003** _(RF2)_: El sistema debe permitir iniciar sesión con email y contraseña, según RN3.
- **FR-004** _(RF3)_: El sistema debe permitir cerrar sesión en el dispositivo que se está usando, sin pedir confirmación, desde la pantalla de la patente y desde la pantalla principal. Los demás dispositivos siguen con la sesión abierta. Después de cerrarla, ninguna pantalla con datos se puede ver, tampoco con el botón Atrás del navegador.
- **FR-005** _(RF4)_: El sistema debe permitir recuperar la contraseña con un enlace enviado al email de la cuenta, según RN4.
- **FR-006** _(RF5)_: El sistema debe permitir eliminar la cuenta desde la pantalla de la patente y desde la pantalla principal, pidiendo la contraseña para confirmar, según RN9.
- **FR-007** _(RF6)_: Sin una sesión iniciada, solo se puede crear una cuenta, iniciar sesión, recuperar la contraseña y abrir los enlaces de confirmación y de recuperación. Cualquier otra dirección de Guantera lleva a la pantalla Iniciá sesión, y después de entrar, a la pantalla de la patente o a la principal. Con la sesión iniciada, las pantallas para crear una cuenta, iniciar sesión y recuperar la contraseña llevan a la pantalla de la patente o a la principal.
- **FR-008** _(RN5)_: El sistema debe mantener la sesión abierta en cada dispositivo según RN5, en varios dispositivos a la vez.
- **FR-009**: Los campos de contraseña deben dejar pegar y completar con el gestor de contraseñas del navegador, y tener un botón Mostrar / Ocultar. La contraseña nunca se muestra fuera de su campo ni se manda por email, y se guarda de forma que nadie pueda leerla, tampoco quien administra Guantera.
- **FR-010**: Si la sesión de un dispositivo se cerró (venció, se creó una contraseña nueva o se eliminó la cuenta), la próxima acción en ese dispositivo debe llevar a la pantalla Iniciá sesión con "Tu sesión se cerró. Iniciá sesión de nuevo." Lo guardado no se pierde; lo que no se guardó, sí.
- **FR-011**: La pantalla Creá tu cuenta debe mostrar, debajo del botón Crear cuenta, "Usamos tu email solo para tu cuenta y para mandarte los enlaces de Guantera. Podés eliminar tu cuenta cuando quieras."
- **FR-012**: La pantalla de la patente y la pantalla principal deben mostrar "Entraste como [email]", con el email de la cuenta según RN1. Reemplaza FR-014 de v1.

**Datos**

- **FR-013** _(RF7)_: El sistema debe guardar el vehículo y sus services en la cuenta, y mostrarlos en cualquier dispositivo donde se inicie sesión con esa cuenta. Reemplaza FR-013 de v1.
- **FR-014** _(RF8)_: Un cambio hecho en un dispositivo debe verse en otro al actualizar la pantalla o volver a abrir Guantera. No hace falta que aparezca solo.
- **FR-015** _(RF9)_: Cada cuenta tiene un solo vehículo. La primera vez que se entra con una cuenta, y cada vez que la cuenta no tiene vehículo, el sistema debe pedir la patente, con las reglas de FR-001 de v1.
- **FR-016** _(RN6)_: Cada cuenta debe ver solo su propio vehículo y sus propios services. La misma patente puede estar en cuentas distintas. Una dirección que lleva a datos de otra cuenta, o a datos que no existen, debe mostrar "No encontramos lo que buscás." con el botón Ir al inicio, y ningún dato.
- **FR-017** _(RN7)_: El sistema debe aplicar las reglas de RN7 a los cambios hechos desde dos dispositivos a la vez.
- **FR-018** _(CA18)_: Si se pierde la conexión al guardar cualquier cambio (patente, service nuevo, edición o eliminación), el sistema debe mostrar "No se pudo guardar. Revisá tu conexión e intentá de nuevo.", no debe mostrar el cambio como guardado y no debe borrar lo escrito. Si la lista no carga por falta de conexión, debe mostrar "No se pudo cargar. Revisá tu conexión e intentá de nuevo." con el botón Reintentar. Si la libreta no se puede descargar por falta de conexión, debe mostrar "No se pudo descargar la libreta. Revisá tu conexión e intentá de nuevo." al lado de Descargar libreta, no debe descargar nada y debe dejar volver a tocar el botón (CL33). Reemplaza FR-016 de v1.
- **FR-019**: Los datos de la cuenta, del vehículo y de los services solo viajan entre el dispositivo del dueño y Guantera. No se comparten con nadie. La única excepción es el email, que se usa para enviar los enlaces de RN4 y RN10. Nadie que esté en la misma red que el dueño, por ejemplo en un Wi-Fi público, puede ver sus datos ni su contraseña. Reemplaza FR-015 de v1.
- **FR-020** _(RN11)_: El sistema debe hacer copias de seguridad según RN11.
- **FR-021** _(RN8)_: El sistema debe cumplir los tiempos de RN8.

**Dispositivos, idioma y accesibilidad**

- **FR-022**: Las pantallas, los mensajes y los emails nuevos deben cumplir FR-018, FR-019 y FR-020 de v1: se usan completos desde un celular de 320 píxeles de ancho, están en español de Argentina con voseo, usan exactamente los textos de esta spec y cumplen WCAG 2.2 nivel AA, también con teclado, TalkBack, VoiceOver y la letra agrandada al 200 %.

**Disponibilidad y registro**

- **FR-023**: Guantera debe estar disponible el 99,5 % de cada mes, contando los mantenimientos: como máximo unas 3 horas y media sin servicio por mes. Mientras no responde, se aplican los mensajes de FR-018 y no se pierde nada de lo guardado.
- **FR-024** _(RN13)_: El sistema debe guardar un registro de actividad según RN13.

**Esperas**

- **FR-025**: Mientras Guantera guarda, elimina, inicia sesión o manda un enlace, el botón que se tocó debe mostrar el texto de espera de "Textos de la interfaz" y no se debe poder volver a tocar hasta que termina, como "Armando la libreta…" en FR-011 de v1. El lector de pantalla anuncia ese texto. Tocar dos veces seguidas hace una sola acción. Mientras se carga la lista de services, se ve "Cargando…".

### Reglas de negocio

#### RN1. Email

- Tiene que tener formato de email: una sola @, algo antes y un dominio con al menos un punto después, sin espacios en el medio y con hasta 254 caracteres. "ana@mail.com" se acepta. "ana@mail", "ana mail.com" y "ana@@mail.com" se rechazan con el mensaje: "El email no es válido."
- Un email vacío se rechaza con "Ingresá tu email."
- No se distinguen mayúsculas ni se tienen en cuenta los espacios al principio o al final. " Ana@Mail.com " y "ana@mail.com" son el mismo email, para crear la cuenta, iniciar sesión y recuperar la contraseña.
- Se muestra en minúsculas y sin espacios: "Entraste como ana@mail.com".
- Un email tiene una sola cuenta confirmada. Si ya existe, se muestra: "Ya existe una cuenta con ese email." Una cuenta sin confirmar no ocupa el email (RN10).

#### RN2. Contraseña

- Entre 8 y 64 caracteres. Cada carácter cuenta como uno, como lo contaría una persona: "ñ" o "€" cuentan uno.
- Admite cualquier carácter, incluidos espacios, letras con tilde y símbolos. No se recortan los espacios. Distingue mayúsculas: "Auto1234" y "auto1234" son contraseñas distintas.
- "auto1234" se acepta. "auto123" se rechaza con el mensaje: "La contraseña tiene que tener al menos 8 caracteres."
- Una contraseña vacía se rechaza con "Ingresá tu contraseña."
- Una contraseña de más de 64 caracteres se rechaza al tocar el botón con "La contraseña puede tener hasta 64 caracteres." Lo escrito no se corta.
- No se pide repetirla. El botón Mostrar deja ver lo escrito.
- Las mismas reglas valen para la contraseña nueva de RN4, que puede ser igual a la anterior.

#### RN3. Inicio de sesión

- Si el email o la contraseña no coinciden, se muestra: "Email o contraseña incorrectos." No se dice cuál de los dos falló. Con un email que no tiene cuenta pasa lo mismo.
- Con el email de una cuenta sin confirmar y la contraseña correcta, no se entra: se ve la pantalla Confirmá tu email (RN10).
- Después de 5 intentos fallidos seguidos en la misma cuenta, desde cualquier dispositivo, el inicio de sesión de esa cuenta se bloquea por 15 minutos con el mensaje: "Demasiados intentos. Probá de nuevo en 15 minutos." El quinto intento todavía muestra "Email o contraseña incorrectos." Desde el sexto aparece el mensaje de bloqueo, aunque la contraseña sea correcta.
- Ejemplo: 5 intentos fallidos a las 10:00 bloquean la cuenta hasta las 10:15. A las 10:16, con la contraseña correcta, se entra.
- Intentar durante el bloqueo no lo alarga ni suma intentos.
- El contador vuelve a 0 con un inicio de sesión correcto, cuando termina el bloqueo y cuando se crea una contraseña nueva (RN4). La contraseña nueva también levanta el bloqueo.
- Un email que no tiene cuenta se comporta igual: desde el sexto intento muestra el mensaje de bloqueo.
- El bloqueo no cierra las sesiones que ya estaban abiertas.
- Una contraseña incorrecta al eliminar la cuenta (RN9) cuenta como un intento fallido.

#### RN4. Recuperar la contraseña

- Al pedir la recuperación, siempre se muestra: "Si existe una cuenta con ese email, te enviamos un enlace para crear una contraseña nueva." Se muestra el mismo mensaje exista o no la cuenta.
- Solo se envía el email si la cuenta existe y está confirmada.
- El email llega con el asunto "Recuperá tu contraseña de Guantera" y un enlace.
- El enlace sirve una sola vez y vence a la hora. Ejemplo: si se pidió a las 10:00, funciona hasta las 11:00, y a las 11:01 muestra "El enlace venció. Pedí uno nuevo."
- Si se pide un enlace nuevo, el anterior deja de funcionar.
- Un enlace usado, vencido o reemplazado muestra "El enlace venció. Pedí uno nuevo." con el botón Pedir otro enlace, y no permite crear una contraseña.
- El enlace funciona en cualquier dispositivo, con o sin una sesión abierta.
- Al crear la contraseña nueva, se cierra la sesión en todos los dispositivos, también en el que se usó el enlace. Se va a la pantalla Iniciá sesión con "Listo. Ya podés entrar con tu contraseña nueva." y la contraseña anterior deja de funcionar.

#### RN5. Sesión

- La sesión queda abierta en ese dispositivo hasta que el dueño la cierra o pasan 30 días sin entrar. Cada vez que se abre Guantera con la sesión abierta, los 30 días empiezan de nuevo. Ejemplo: si entró por última vez el 01/12/2026 a las 10:00, la sesión sigue abierta hasta el 31/12/2026 a las 10:00.
- Se puede tener la sesión abierta en varios dispositivos a la vez.
- Cerrar sesión en un dispositivo no la cierra en los demás.
- La sesión se cierra en todos los dispositivos al crear una contraseña nueva (RN4) y al eliminar la cuenta (RN9).
- Cuando la sesión de un dispositivo se cerró, la próxima acción lleva a la pantalla Iniciá sesión con "Tu sesión se cerró. Iniciá sesión de nuevo." (FR-010).

#### RN6. Patente en distintas cuentas

- La misma patente puede estar en cuentas distintas. Cada cuenta tiene su propio historial y no ve el de las otras.
- Ejemplo: Ana tiene AB 123 CD con 5 services y le vende el auto a Juan. Juan registra AB 123 CD en su cuenta y empieza con la libreta vacía. Ana sigue viendo sus 5 services.

#### RN7. Cambios desde dos dispositivos a la vez

- Si se cargan dos services al mismo tiempo, uno desde cada dispositivo, se guardan los dos. Para desempatar el orden de RN6 de v1, cuenta el orden en que llegaron a la cuenta.
- Si se edita el mismo service desde dos dispositivos, queda el último que se guardó, completo: no se mezclan datos de las dos ediciones.
- Si se intenta guardar un service que se eliminó desde otro dispositivo, se muestra: "Este service fue eliminado desde otro dispositivo." y no se guarda. Después se vuelve a la lista, ya sin ese service.
- Si el vehículo se eliminó desde otro dispositivo, cualquier cambio (cargar, editar o eliminar un service, o corregir la patente) muestra "Este vehículo fue eliminado desde otro dispositivo.", no se guarda y se pide la patente.
- Si la patente se registra desde dos dispositivos a la vez en una cuenta sin vehículo, queda la última que se guardó.
- Eliminar un service o el vehículo que ya se eliminó desde otro dispositivo no muestra ningún error: desaparece de la pantalla.
- La libreta se arma con lo que está guardado en la cuenta al momento de descargarla, aunque la pantalla no se haya actualizado.

#### RN8. Rendimiento

- Con 1.000 dueños usando Guantera al mismo tiempo:
  - Iniciar sesión, guardar, editar, eliminar y ver la lista de services tarda menos de 1 segundo.
  - Descargar una libreta de 100 services tarda menos de 3 segundos.
- La lista de services tarda menos de 1 segundo tanto con 1 service como con 100.
- Cómo se mide:
  - **Con 1.000 dueños** (CA17): la prueba mide cuánto tarda Guantera en responder cada acción, sin contar la red ni el celular del dueño. El 95 % de las veces, cada acción tiene que cumplir su tiempo, y ninguna puede terminar en error. El perfil de la prueba está en Assumptions.
  - **En el celular** (CA16): en el celular de referencia de v1, con datos móviles 4G y Guantera ya abierta antes en ese celular: la lista, desde que se toca el ícono o el enlace de Guantera hasta que se ve; la libreta, desde que se toca Descargar libreta hasta que termina de bajar. Estos 3 segundos reemplazan los 10 segundos de SC-002 de v1.

#### RN9. Eliminar la cuenta

- Se pide la contraseña con "¿Eliminar tu cuenta? Se borran tu email, el vehículo y todos sus services. No se puede deshacer. Si querés una copia, descargá la libreta antes." y los botones Eliminar cuenta y Cancelar. Con Cancelar no cambia nada.
- Con la contraseña vacía aparece "Ingresá tu contraseña." Con una contraseña incorrecta aparece "La contraseña es incorrecta.", la cuenta sigue y el intento cuenta para el bloqueo de RN3. Con la cuenta bloqueada aparece el mensaje de bloqueo de RN3.
- Se borran de forma definitiva el email, el vehículo y todos los services. En las copias de seguridad desaparecen en el plazo de RN11, y en el registro de actividad, en el de RN13.
- Se cierra la sesión en todos los dispositivos. En el que se eliminó, se va a la pantalla Iniciá sesión con "Tu cuenta fue eliminada." En los demás, la próxima acción lleva a la pantalla Iniciá sesión (CL9).
- Los enlaces de confirmación y de recuperación de esa cuenta dejan de funcionar.
- El email queda libre para crear una cuenta nueva, que hay que confirmar (RN10) y que empieza vacía.

#### RN10. Confirmar el email

- Al crear la cuenta, se envía un email con el asunto "Confirmá tu email de Guantera" y un enlace. Se ve la pantalla Confirmá tu email, que dice "Te enviamos un enlace a ana@mail.com. Tocalo para entrar a Guantera. Si no lo ves, revisá el correo no deseado." y tiene el botón Reenviar el enlace.
- Hasta que se toca el enlace, la cuenta está sin confirmar: no se puede entrar y no tiene datos.
- El enlace sirve una sola vez y vence a las 24 horas. Ejemplo: si la cuenta se creó el 01/12/2026 a las 10:00, el enlace funciona hasta el 02/12/2026 a las 10:00, y a las 10:01 muestra "El enlace venció. Pedí uno nuevo." con el botón Iniciar sesión.
- Reenviar el enlace manda uno nuevo, muestra "Te enviamos un enlace nuevo a ana@mail.com." y el anterior deja de funcionar.
- Si se inicia sesión con el email de una cuenta sin confirmar y la contraseña correcta, se ve la pantalla Confirmá tu email con "Todavía no confirmaste tu email. Revisá el enlace que te mandamos a ana@mail.com o pedí uno nuevo." y el botón Reenviar el enlace.
- Al tocar un enlace válido, la cuenta queda confirmada, se entra a Guantera en ese dispositivo y se pide la patente. En otro dispositivo hay que iniciar sesión.
- Una cuenta sin confirmar no ocupa el email. Si se crea una cuenta con el mismo email, la nueva reemplaza a la anterior, con la contraseña nueva, y los enlaces anteriores dejan de funcionar.
- Una cuenta que no se confirma en 7 días se borra.
- La recuperación de RN4 no envía nada a una cuenta sin confirmar.

#### RN11. Copias de seguridad

- Se hace una copia de seguridad de todas las cuentas una vez por día, y cada copia se guarda 30 días.
- Si Guantera tiene una falla, se restaura la última copia. Se pierde como máximo lo guardado en las últimas 24 horas.
- Los datos de una cuenta eliminada desaparecen de todas las copias en 30 días como máximo. Mientras tanto nadie los ve, y si se restaura una copia, esa cuenta no vuelve.

#### RN12. Límite de emails

- A un mismo email se le manda como máximo 1 email por minuto y 5 en los últimos 60 minutos de cada tipo: los de confirmación (RN10) tienen su límite y los de recuperación (RN4), el suyo. Así, pedir la recuperación justo después de confirmar la cuenta manda el email. Se cuenta el email según RN1.
- Ejemplo: si se mandaron emails de recuperación a ana@mail.com a las 10:00, 10:01, 10:02, 10:03 y 10:04, a las 10:05 no se manda otro de recuperación. A las 11:00 ya se puede mandar uno. Los emails de confirmación no cuentan para ese límite.
- Al crear la cuenta o al tocar Reenviar el enlace, si se pasa el límite, aparece "Esperá unos minutos para pedir otro enlace.", no se envía nada y, al crear la cuenta, la cuenta no se crea.
- Al pedir la recuperación, si se pasa el límite, se muestra el mismo mensaje de RN4 y no se envía nada, así no se sabe si la cuenta existe.

#### RN13. Registro de actividad

- Guantera guarda un registro de qué pasó y cuándo: inicios de sesión correctos y fallidos, bloqueos de RN3, pedidos de enlaces, cuentas creadas, confirmadas y eliminadas, y errores. Cada entrada puede tener el email y la dirección IP de quien la hizo.
- Nunca guarda contraseñas, enlaces ni datos del vehículo o de los services.
- Cada entrada se borra sola a los 30 días, también la de una cuenta eliminada.
- Solo lo ve quien administra Guantera, para investigar problemas. No se muestra en la app.

### Textos de la interfaz

Siguen vigentes todos los textos de v1, salvo el aviso de la pantalla principal y "No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador.", que se reemplazan por los de esta tabla.

| Situación                                                                         | Texto                                                                                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Email vacío                                                                       | Ingresá tu email.                                                                                                                                                                                                                                                              |
| Email con formato no válido                                                       | El email no es válido.                                                                                                                                                                                                                                                         |
| Email con una cuenta confirmada, al crear una cuenta                              | Ya existe una cuenta con ese email.                                                                                                                                                                                                                                            |
| Contraseña vacía                                                                  | Ingresá tu contraseña.                                                                                                                                                                                                                                                         |
| Contraseña de menos de 8 caracteres                                               | La contraseña tiene que tener al menos 8 caracteres.                                                                                                                                                                                                                           |
| Contraseña de más de 64 caracteres                                                | La contraseña puede tener hasta 64 caracteres.                                                                                                                                                                                                                                 |
| Email o contraseña incorrectos                                                    | Email o contraseña incorrectos.                                                                                                                                                                                                                                                |
| Bloqueo por intentos fallidos                                                     | Demasiados intentos. Probá de nuevo en 15 minutos.                                                                                                                                                                                                                             |
| Recuperación pedida                                                               | Si existe una cuenta con ese email, te enviamos un enlace para crear una contraseña nueva.                                                                                                                                                                                     |
| Enlace usado, vencido o reemplazado                                               | El enlace venció. Pedí uno nuevo. — Botón: Pedir otro enlace (recuperación) o Iniciar sesión (confirmación)                                                                                                                                                                    |
| Contraseña nueva creada                                                           | Listo. Ya podés entrar con tu contraseña nueva.                                                                                                                                                                                                                                |
| Sesión cerrada desde otro dispositivo o vencida                                   | Tu sesión se cerró. Iniciá sesión de nuevo.                                                                                                                                                                                                                                    |
| Contraseña incorrecta al eliminar la cuenta                                       | La contraseña es incorrecta.                                                                                                                                                                                                                                                   |
| Cuenta eliminada                                                                  | Tu cuenta fue eliminada.                                                                                                                                                                                                                                                       |
| Service eliminado desde otro dispositivo                                          | Este service fue eliminado desde otro dispositivo.                                                                                                                                                                                                                             |
| Vehículo eliminado desde otro dispositivo                                         | Este vehículo fue eliminado desde otro dispositivo.                                                                                                                                                                                                                            |
| Sin conexión al guardar                                                           | No se pudo guardar. Revisá tu conexión e intentá de nuevo.                                                                                                                                                                                                                     |
| Sin conexión al cargar la lista                                                   | No se pudo cargar. Revisá tu conexión e intentá de nuevo. — Botón: Reintentar                                                                                                                                                                                                  |
| Sin conexión al descargar la libreta                                              | No se pudo descargar la libreta. Revisá tu conexión e intentá de nuevo.                                                                                                                                                                                                        |
| Dirección de otra cuenta o que no existe                                          | No encontramos lo que buscás. — Botón: Ir al inicio                                                                                                                                                                                                                            |
| Pantalla Iniciá sesión                                                            | Título: Iniciá sesión — Campos: Email, Contraseña — Botón: Entrar — Enlaces: Crear una cuenta, Me olvidé la contraseña                                                                                                                                                         |
| Pantalla Creá tu cuenta                                                           | Título: Creá tu cuenta — Campos: Email, Contraseña (ayuda: Entre 8 y 64 caracteres.) — Botón: Crear cuenta — Debajo del botón: Usamos tu email solo para tu cuenta y para mandarte los enlaces de Guantera. Podés eliminar tu cuenta cuando quieras. — Enlace: Ya tengo cuenta |
| Pantalla Confirmá tu email, después de crear la cuenta                            | Título: Confirmá tu email — Texto: Te enviamos un enlace a [email]. Tocalo para entrar a Guantera. Si no lo ves, revisá el correo no deseado. — Botón: Reenviar el enlace — Enlace: Volver a iniciar sesión                                                                    |
| Pantalla Confirmá tu email, al iniciar sesión sin confirmar                       | Texto: Todavía no confirmaste tu email. Revisá el enlace que te mandamos a [email] o pedí uno nuevo. — Botón: Reenviar el enlace — Enlace: Volver a iniciar sesión                                                                                                             |
| Enlace de confirmación reenviado                                                  | Te enviamos un enlace nuevo a [email].                                                                                                                                                                                                                                         |
| Límite de emails superado, al crear la cuenta o al reenviar la confirmación       | Esperá unos minutos para pedir otro enlace.                                                                                                                                                                                                                                    |
| Espera en el botón Guardar (patente, service, corregir patente, contraseña nueva) | Guardando…                                                                                                                                                                                                                                                                     |
| Espera en el botón Entrar                                                         | Entrando…                                                                                                                                                                                                                                                                      |
| Espera en el botón Crear cuenta                                                   | Creando la cuenta…                                                                                                                                                                                                                                                             |
| Espera en los botones Enviar enlace y Reenviar el enlace                          | Enviando…                                                                                                                                                                                                                                                                      |
| Espera en los botones Eliminar y Eliminar cuenta                                  | Eliminando…                                                                                                                                                                                                                                                                    |
| Mientras se carga la lista de services                                            | Cargando…                                                                                                                                                                                                                                                                      |
| Pantalla Recuperá tu contraseña                                                   | Título: Recuperá tu contraseña — Campo: Email — Botón: Enviar enlace — Enlace: Volver a iniciar sesión                                                                                                                                                                         |
| Pantalla Creá una contraseña nueva                                                | Título: Creá una contraseña nueva — Campo: Contraseña nueva (ayuda: Entre 8 y 64 caracteres.) — Botón: Guardar                                                                                                                                                                 |
| Botón de los campos de contraseña                                                 | Mostrar / Ocultar                                                                                                                                                                                                                                                              |
| Pantalla de la patente y pantalla principal                                       | Texto: Entraste como [email] — Botones, además de los de v1: Cerrar sesión, Eliminar cuenta                                                                                                                                                                                    |
| Pantalla Eliminar cuenta                                                          | Título: Eliminar cuenta — Texto: ¿Eliminar tu cuenta? Se borran tu email, el vehículo y todos sus services. No se puede deshacer. Si querés una copia, descargá la libreta antes. — Campo: Contraseña — Botones: Eliminar cuenta, Cancelar                                     |
| Email de confirmación                                                             | Remitente: Guantera — Asunto: Confirmá tu email de Guantera — Texto: Hola. Tocá este enlace para confirmar tu email y entrar a Guantera: [enlace] El enlace sirve una sola vez y vence en 24 horas. Si no creaste una cuenta en Guantera, ignorá este email.                   |
| Email de recuperación                                                             | Remitente: Guantera — Asunto: Recuperá tu contraseña de Guantera — Texto: Hola. Tocá este enlace para crear una contraseña nueva: [enlace] El enlace sirve una sola vez y vence en 1 hora. Si no pediste una contraseña nueva, ignorá este email: tu contraseña sigue igual.   |

En los dos emails, `[enlace]` va solo en su renglón, con un renglón vacío antes y otro después, y sin ningún signo pegado. Si le sigue un punto, el cliente de email puede sumarlo al enlace, y entonces el enlace no sirve.

### Key Entities

- **Cuenta**: pertenece a un dueño. Datos: el email (según RN1), la contraseña (guardada de forma que nadie pueda leerla, FR-009), si está confirmada o no, y los intentos fallidos y el bloqueo de RN3. Tiene cero o un vehículo.
- **Sesión**: la cuenta abierta en un dispositivo. Una cuenta puede tener varias. Vence a los 30 días sin entrar (RN5).
- **Enlace de confirmación**: lo recibe una cuenta sin confirmar. Sirve una vez y vence a las 24 horas. Solo funciona el último (RN10).
- **Enlace de recuperación**: lo recibe una cuenta confirmada. Sirve una vez y vence a la hora. Solo funciona el último (RN4).
- **Vehículo**: el mismo de v1, pero pertenece a una cuenta en lugar de a un navegador. Su único dato es la patente. Tiene cero o más services.
- **Service**: el mismo de v1. El orden de carga que desempata RN6 de v1 es el orden en que llegó a la cuenta.
- **Libreta**: la misma de v1. Se arma con lo guardado en la cuenta al descargarla. Guantera no la guarda.
- **Copia de seguridad**: una por día, con todas las cuentas. Se guarda 30 días (RN11).
- **Entrada del registro de actividad**: qué pasó, cuándo y, si corresponde, el email y la dirección IP. Se borra a los 30 días (RN13).

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Desde el celular de referencia, un dueño nuevo crea su cuenta, confirma el email y registra la patente en menos de 3 minutos.
- **SC-002**: El email de confirmación y el de recuperación llegan en menos de 5 minutos a la bandeja de entrada, no al correo no deseado, de una cuenta de Gmail y de una de Outlook.
- **SC-003**: En el celular de referencia con datos móviles 4G y 100 services cargados, la lista aparece en menos de 1 segundo y la libreta se termina de descargar en menos de 3 segundos. Con 1 service, la lista también aparece en menos de 1 segundo. La lista se mide desde que se toca el ícono o el enlace de Guantera, con Guantera ya abierta antes en ese celular (RN8). _(CA16)_
- **SC-004**: La prueba de 1.000 dueños simultáneos informa que, para cada acción de RN8, el 95 % de las veces se cumplió su tiempo, que ninguna acción terminó en error y que ningún dueño recibió datos de otro. _(CA17)_
- **SC-005**: Un dueño que entra desde un dispositivo que nunca usó ve su patente y todos sus services: no se pierde ninguno al cambiar de celular.
- **SC-006**: En una prueba de restauración, después de restaurar la última copia se ve todo lo guardado hasta la hora de esa copia, y ninguna cuenta eliminada vuelve. Si se restaura una copia hecha 30 días después de eliminar una cuenta, no aparece ningún dato de esa cuenta.
- **SC-007**: Desde el celular de referencia y con la sesión abierta, el dueño carga un service en menos de 1 minuto, desde que abre Guantera hasta que lo ve en la lista, como en SC-001 de v1.
- **SC-008**: Los criterios CA1–CA19 de esta spec y los de v1 que siguen vigentes se cumplen al usar la app como lo haría el dueño, desde un celular y desde una computadora.
- **SC-009**: Las pantallas nuevas (Iniciá sesión, Creá tu cuenta, Confirmá tu email, Recuperá tu contraseña, Creá una contraseña nueva y Eliminar cuenta) y los botones Cerrar sesión y Eliminar cuenta se usan enteros solo con el teclado en una computadora y solo con TalkBack o VoiceOver en un celular. A 320 píxeles y con la letra al 200 % no se corta ni se tapa nada. Se puede iniciar sesión con el gestor de contraseñas del navegador.
- **SC-010**: Un control externo que prueba Guantera cada minuto informa que, en cada mes, estuvo disponible el 99,5 % del tiempo o más, contando los mantenimientos. _(FR-023)_
- **SC-011**: Al revisar el registro de actividad, ninguna entrada tiene más de 30 días y ninguna tiene una contraseña, un enlace ni datos del vehículo o de un service. _(RN13)_

## Assumptions

- Siguen valiendo los supuestos de v1 sobre navegadores (Chrome, Safari, Firefox y Edge de los últimos 2 años), el celular de referencia (Samsung Galaxy A14 o Motorola Moto G23 con Chrome), la conexión a internet necesaria para abrir Guantera, "hoy" como fecha del dispositivo y quien recibe la libreta.
- Para RN8 y SC-003, el celular de referencia usa datos móviles 4G.
- **Prueba de 1.000 dueños** (RN8, CA17, SC-004): 1.000 cuentas confirmadas distintas, la mitad con 1 service y la mitad con 100. Durante 10 minutos, cada dueño simulado repite iniciar sesión, ver la lista, cargar un service, editarlo, eliminarlo y descargar la libreta, con unos 30 segundos entre una acción y la siguiente: unas 33 acciones por segundo en total. Se hace en un entorno igual al de producción. La prueba comprueba que cada respuesta tiene solo datos de la cuenta que la pidió.
- Según el principio 5 de la constitución (v1.1.0), "usuario" era el navegador mientras Guantera no tuviera cuentas. Desde v2, el usuario es la cuenta: cada cuenta ve únicamente su propia patente y sus propios services.
- El email y la contraseña son lo imprescindible para tener una cuenta (principio 5). No se pide ningún otro dato.
- v1 no está en producción, así que nadie tiene datos de v1 en su navegador (CL10).
- Las cuentas confirmadas no vencen ni se borran por falta de uso. Solo vence la sesión (RN5).
- Una cuenta sin confirmar se borra a los 7 días, porque no tiene datos y guardar su email no sirve para nada (principio 5).
- La línea de FR-011 informa para qué se usa el email, como pide la ley argentina de datos personales (25.326). Conviene que la revise alguien que sepa de la ley antes de publicar.
- Guantera necesita un servicio de envío de emails. Ese servicio recibe solo el email del dueño y el enlace (FR-019).
- Las verificaciones manuales que quedaron pendientes de v1 (T096, T098, T099 y T100 de [tasks.md de v1](../001-libreta-services/tasks.md)) se hacen en esta versión, sobre v2. T097 se reemplaza por la verificación de FR-019. Las tareas de esta versión las incluyen.

### Fuera de alcance

- Pagos y planes.
- Más de un vehículo por cuenta.
- Usar Guantera sin cuenta.
- Iniciar sesión con Google, Facebook u otros servicios.
- Verificación en dos pasos.
- Cambiar el email de la cuenta.
- Cambiar la contraseña sin usar la recuperación por email.
- Ver o cerrar las sesiones de otros dispositivos, salvo al crear una contraseña nueva o al eliminar la cuenta.
- Pedir datos personales además del email, como nombre, DNI o teléfono.
- Pasar a la cuenta los datos guardados en el dispositivo con v1.
- Transferir el historial de una patente a otra cuenta.
- Ver los cambios de otro dispositivo sin actualizar la pantalla.
- Usar Guantera sin conexión a internet.
- Una página de privacidad o de términos y condiciones. Solo está la línea de FR-011.
- Avisar por email de un inicio de sesión nuevo o de un cambio de contraseña.
- Todo lo que ya estaba fuera de alcance en v1, salvo las cuentas, la sincronización entre dispositivos y la recuperación de datos: importar datos, otros datos del vehículo o del service, recordatorios, totales o estadísticas, buscar o filtrar, compartir la libreta desde la app, verificar la patente en un registro oficial, otros idiomas o monedas y la accesibilidad de la libreta PDF.
