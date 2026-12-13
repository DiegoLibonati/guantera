<!--
Sync Impact Report
==================
Cambio de versión: 2.0.1 → 3.0.0 (MAJOR: redefine un principio)

Origen: la spec 011 (Guantera v11) suma el inglés de Estados Unidos, con millas y fechas
MM/DD/YYYY, y la moneda de cada service (ARS o USD). Eso choca con "Toda la interfaz ... en
español" y con "Los montos están en pesos argentinos". El dueño eligió, el 2026-12-13,
enmendar la constitución antes de escribir la spec, con su texto tal cual.

Principios modificados:
- 2. Español de Argentina → 2. Idiomas y mercado: Guantera pasa a tener dos idiomas, con
  el español rioplatense como original y predeterminado. Cada idioma tiene sus formatos,
  las distancias se guardan en kilómetros, cada costo tiene su moneda sin conversiones, las
  direcciones siguen en inglés y todo texto nuevo se escribe en los dos idiomas. Dejan de
  ser principio los formatos únicos `$ 1.234,56`, `45.000 km` y `DD/MM/AAAA`: siguen como
  formatos del español.

Principios agregados o quitados: ninguno.
Secciones agregadas o quitadas: ninguna.

Dependencias revisadas:
- .specify/templates/*: no cambian, porque leen la constitución al ejecutarse.
- specs/011-idiomas-monedas/spec.md: cita la versión 3.0.0.
- specs/001 a 010: son registro histórico y no se editan.
- CLAUDE.md: "Textos en español de Argentina con voseo ... Formatos con helpers propios"
  queda para el último paso del plan de 011, que lo actualiza con los dos idiomas.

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

### 2. Idiomas y mercado

- Guantera está en dos idiomas: español rioplatense, con voseo, que es el original y el
  predeterminado, e inglés de Estados Unidos.
- Cada idioma usa sus formatos: en español, DD/MM/AAAA, 1.234,56 y kilómetros; en inglés,
  MM/DD/YYYY, 1,234.56 y millas.
- Las distancias se guardan siempre en kilómetros. Las millas son solo otra forma de
  mostrarlas.
- Cada costo tiene su moneda: peso argentino (ARS) o dólar estadounidense (USD). Nunca se
  convierte de una moneda a otra.
- Las direcciones (URL) van en inglés en los dos idiomas.
- Todo texto nuevo se escribe en los dos idiomas.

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

**Versión**: 3.0.0 | **Ratificada**: 2026-11-28 | **Última enmienda**: 2026-12-13
