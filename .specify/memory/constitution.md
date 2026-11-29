<!--
Sync Impact Report
==================
Cambio de versión: 1.1.0 → 2.0.0 (MAJOR: se quita un principio)

Origen: el dueño pidió, el 2026-11-29, que la constitución tenga solo reglas de producto y
que lo técnico viva en CLAUDE.md.

Principios quitados:
- 6. Código sin comentarios ni secretos: es una convención técnica. Pasa sin cambios de
  alcance a la sección Convenciones de CLAUDE.md (sin comentarios en código fuente, tests,
  estilos, configuración y archivos de publicación, salvo .specify/ y .claude/; nunca
  claves, contraseñas ni tokens en el código).

Principios modificados: ninguno. Los principios 1 a 5 quedan con el mismo texto.

Secciones agregadas: ninguna.
Secciones quitadas: ninguna.
Gobierno: una regla nueva que deja lo técnico en CLAUDE.md.

Dependencias revisadas:
- .specify/templates/*: no cambian, porque leen la constitución al ejecutarse.
- specs/001-libreta-services y specs/002-cuentas-sincronizacion (plan.md, tasks.md):
  citan el "principio 6" porque se cerraron con la versión 1.1.0. Son registro histórico y
  no se editan.
- CLAUDE.md: ya tiene la regla en Convenciones.

Pendientes:
- client/eslint.config.js y server/eslint.config.js: el mensaje de la regla no-comments
  dice "(principio 6)". Hay que cambiarlo para que no cite un principio que ya no existe.
-->
# Constitución de Guantera

Guantera es una herramienta web para que los dueños de vehículos lleven el registro de los
services de cada vehículo por patente y lo descarguen como libreta en PDF.

Estas reglas no se negocian y están por encima de la spec, el plan y las tareas.

## Principios fundamentales

### 1. Lo más simple que cumpla la spec

- Ante dos soluciones, se elige la más simple que cumpla la spec vigente.
- No se agrega nada para necesidades futuras que ninguna spec pide todavía.
- Si una spec exige una solución compleja, se acepta, y el plan explica por qué una opción
  más simple no alcanza.

### 2. Español de Argentina

- Toda la interfaz, los mensajes, los errores y la libreta en PDF están en español
  rioplatense, con voseo.
- Los montos están en pesos argentinos (ARS), con formato `$ 1.234,56`.
- Los kilómetros se muestran como `45.000 km`.
- Las fechas se muestran como `DD/MM/AAAA`.

### 3. Cero alcance fantasma

- Solo se construye lo que está escrito en la spec.
- Una idea nueva se propone por escrito y no se construye hasta que esté en una spec.
- Si la spec es ambigua, se pregunta. No se supone.

### 4. Verificable sin leer código

- Cada criterio de éxito se comprueba usando la aplicación, como lo haría el dueño de un
  vehículo.
- Si un criterio solo se puede verificar leyendo código, se reescribe.

### 5. Respeto por los datos del usuario

- Se pide solo lo imprescindible para registrar vehículos y services.
- No se piden datos "por si acaso".
- Cada usuario ve únicamente sus propias patentes y services. Mientras Guantera no tenga
  cuentas, "usuario" es el navegador de un dispositivo: lo que se guarda en un navegador
  nunca se muestra en otro.
- La aplicación nunca guarda datos de tarjetas. Los pagos los procesa un proveedor externo.

## Gobierno

- Si la spec, el plan o las tareas chocan con esta constitución, gana la constitución.
- Esta constitución tiene solo reglas de producto. Las decisiones técnicas y las
  convenciones de código viven en `CLAUDE.md`, que no puede contradecirla.
- Cambiarla es una decisión explícita: se edita este documento, se sube la versión y se
  anota el motivo.

**Versión**: 2.0.0 | **Ratificada**: 2026-11-28 | **Última enmienda**: 2026-11-29
