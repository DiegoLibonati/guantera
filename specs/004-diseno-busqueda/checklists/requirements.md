# Specification Quality Checklist: Guantera v4 — Diseño, búsqueda y último service

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-11-30
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- Primera pasada, el 2026-11-30. Las dudas P1–P8 y los supuestos S1–S21 se resolvieron con el dueño antes de escribir la spec y están en Clarifications.
- Segunda pasada, el 2026-11-30: se resolvió el único [NEEDS CLARIFICATION], sobre cómo se abre el calendario del campo Fecha. En el celular y en la tablet, tocar el campo abre el calendario del dispositivo, sin teclado; en la computadora se escribe como hoy. Se quitaron el teclado numérico y las barras automáticas, y cambiaron RN6, CL19, los escenarios 4 y 5 de la User Story 1, el escenario 13 de la User Story 6 y la fila de RN2 de v1 en "Cambios sobre v1, v2 y v3". Todos los ítems pasan.
- La tablet va con el celular en el campo Fecha porque cuenta cómo se usa el dispositivo (tocando la pantalla), no el ancho de RN3. Está escrito en RN6.
- Trazabilidad con la descripción: RF1–RF15 → FR-001 a FR-015. RN1–RN17 están completas, con las respuestas integradas. CA1–CA37 están en los escenarios de aceptación y CA38 en SC-011. CL1–CL12 son los de la descripción, y CL13–CL27 salen de las respuestas y los supuestos aceptados.
- Los colores, las tipografías, los px y las distancias son requisitos de diseño del dueño, verificables mirando la aplicación (principio 4 de la constitución), no detalles de implementación.
- Las referencias a `contracts/libreta-pdf.md`, `nplus1 scan` y `/api` en Assumptions son de tareas que vienen de v3, como en la spec de v3. No fijan cómo se implementa v4.
- La sección "Cambios sobre v1, v2 y v3" lista cada requisito, regla, texto y tarea de v1, v2 y v3 que cambia, para que `/speckit-plan` sepa qué partes del código actual tocar.
