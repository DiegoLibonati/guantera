<!--
Sync Impact Report
==================
Cambio de versión: 2.0.0 → 2.0.1 (PATCH: aclaración de un principio, sin cambiar su alcance)

Origen: la spec 008 (Guantera v8, iteración 1) pasa las direcciones de las pantallas al
inglés. El dueño eligió, el 2026-12-07, aclarar el principio 2 para que no se lea como un
choque con "Toda la interfaz ... en español".

Principios modificados:
- 2. Español de Argentina: se suma que las direcciones de las pantallas no son textos de
  la interfaz y van en inglés. Los textos, los mensajes, los errores y la libreta siguen
  en español rioplatense, con voseo.

Principios agregados o quitados: ninguno.
Secciones agregadas o quitadas: ninguna.

Dependencias revisadas:
- .specify/templates/*: no cambian, porque leen la constitución al ejecutarse.
- specs/008-mantenimiento-tecnico/spec.md: cita la versión 2.0.1 en RN6.
- specs/001 a 007: son registro histórico y no se editan.
- CLAUDE.md: no cambia por esta enmienda. El plan de 008 suma la convención de las
  direcciones en su último paso.

Pendientes: ninguno.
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
- Las direcciones de las pantallas, las que se ven en la barra del navegador, no son textos
  de la interfaz: van en inglés.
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

**Versión**: 2.0.1 | **Ratificada**: 2026-11-28 | **Última enmienda**: 2026-12-07
