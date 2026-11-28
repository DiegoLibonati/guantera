<!--
Sync Impact Report
==================
Cambio de versión: 1.0.0 → 1.1.0 (MINOR: se amplía el alcance de dos principios, sin
quitar obligaciones)

Origen: hallazgos C1 y C2 de /speckit-analyze sobre 001-libreta-services, aprobados por
el dueño.

Principios modificados (mismos títulos):
- 5. Respeto por los datos del usuario: mientras Guantera no tenga cuentas, "usuario" es
  el navegador de un dispositivo.
- 6. Código sin comentarios ni secretos: la regla de comentarios vale para el código de
  Guantera (código fuente, tests, estilos, configuración y archivos de publicación). Las
  herramientas de terceros incluidas en el repo (.specify/, .claude/) quedan afuera.

Secciones agregadas: ninguna.
Secciones quitadas: ninguna.

Dependencias revisadas:
- specs/001-libreta-services/spec.md (Assumptions) y plan.md (Constitution Check, filas 5
  y 6): ya citan la v1.1.0.
- .specify/templates/*: no cambian, porque leen la constitución al ejecutarse.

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

### 6. Código sin comentarios ni secretos

- El código de Guantera no lleva comentarios: código fuente, tests, estilos, configuración
  y archivos de publicación. Las herramientas de terceros incluidas en el repo
  (`.specify/`, `.claude/`) quedan afuera.
- Nunca se escriben claves, contraseñas ni tokens en el código.

## Gobierno

- Si la spec, el plan o las tareas chocan con esta constitución, gana la constitución.
- Cambiarla es una decisión explícita: se edita este documento, se sube la versión y se
  anota el motivo.

**Versión**: 1.1.0 | **Ratificada**: 2026-11-28 | **Última enmienda**: 2026-11-28
