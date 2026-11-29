# Mapa de specs

Qué specs hay, qué aporta cada una, en qué estado está y qué cambió de las anteriores. Se actualiza en cada `/speckit-plan` y cada vez que una spec cambia de estado (ver `CLAUDE.md`).

## Specs

| #   | Nombre                                                  | Qué aporta                                                                                                                                                                                                                                                                                                                                                                                   | Estado                                                                                                                                                                                                                                                                                                                                                                        | Rama                                                                                                  |
| --- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 001 | Guantera v1 — Libreta de services                       | Registrar la patente; cargar, editar y eliminar services (fecha, kilometraje, qué se hizo y costo opcional); verlos ordenados; corregir la patente o eliminar el vehículo; descargar la libreta PDF A5 (portada + una hoja por service). SPA sin backend, con los datos en `localStorage`.                                                                                                    | Cerrada el 2026-11-28 y mergeada en `main` (PR #1). **Modificada por 002** (ver 001 -> 002): sigue vigente salvo la persistencia, el aviso de privacidad y la regla de red. Sus verificaciones manuales pendientes pasaron a 002.                                                                                                                                             | `001-libreta-services`                                                                                |
| 002 | Guantera v2 — Cuentas y datos en todos los dispositivos | Cuentas con email y contraseña, confirmación por email, inicio y cierre de sesión, recuperación de la contraseña y eliminación de la cuenta. El vehículo y los services quedan en la cuenta y se ven desde cualquier dispositivo, con reglas para cambios desde dos a la vez. Suma copias diarias, registro de actividad, límite de emails y la prueba de 1.000 dueños. El repo pasa a `client/` + `server/` (Fastify + PostgreSQL). | Cerrada el 2026-11-29, reabierta ese día para la Fase 11 de bugs (T178–T180) y cerrada otra vez. Todo mergeado en `main` (PR #2, #3 y #4). **Modifica 001** (ver 001 -> 002). Pendiente para la próxima spec: T159, T167–T177 y las comprobaciones de T178 y T179 (lista en el cierre de la Fase 11 de su `tasks.md`). | `002-cuentas-sincronizacion`, `002-cuentas-sincronizacion-bugfixes`, `002-cuentas-sincronizacion-cierre` |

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

## Fuera de alcance acumulado (todavía no)

Lo que todavía no construye ninguna spec. Entre corchetes, las specs que lo dejaron afuera.

- Pagos y planes. [001, 002]
- Más de un vehículo por cuenta. [001, 002]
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
- Datos del vehículo además de la patente: tipo, marca, modelo, año o color. [001]
- Datos del service además de fecha, kilometraje, qué se hizo y costo: taller, mecánico, repuestos, fotos o tickets. [001]
- Recordatorios o avisos del próximo service. [001]
- Totales, estadísticas o gráficos. [001]
- Buscar o filtrar services. [001]
- Compartir la libreta desde la app. [001]
- Verificar la patente en un registro oficial. [001]
- Otros idiomas o monedas. [001]
- Accesibilidad de la libreta PDF. [001]

### Ya salieron de la lista

- Cuentas, registro, inicio de sesión y contraseñas: estaban fuera en 001 y entraron en 002.
- Sincronizar los datos entre dispositivos o navegadores: fuera en 001, entró en 002.
- Recuperar los datos si se borran: fuera en 001, entró en 002 (los datos viven en la cuenta, con copias diarias).
- Verificar el email al crear la cuenta: estaba fuera en la descripción de 002 y entró en su clarify (RN10).
