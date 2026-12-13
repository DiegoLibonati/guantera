# Specification Quality Checklist: Guantera v11 — Inglés de Estados Unidos y moneda de cada service

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-13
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

- Validado en una sola pasada, el 2026-12-13, después de las siete preguntas al dueño (todas con la opción recomendada, en "Clarifications") y de enmendar la constitución a 3.0.0.
- El ícono `languages` de Lucide, los códigos ISO de moneda (ARS, USD) y el factor 1,609344 no se cuentan como detalles de implementación: son decisiones de producto que la descripción escribe así. Las menciones al "server" (los mensajes que vienen de él, el idioma que se guarda en la cuenta) vienen de la descripción y de v2, y no dicen cómo se construye.
- La tabla completa de textos en inglés la escribió el agente y la revisa el dueño antes de `/speckit-plan` (aclaración del 2026-12-13). Si cambia algún texto, se corrige la tabla y no hace falta volver a validar.
- Decisiones que quedaron como supuestos, sin preguntar, y que `/speckit-clarify` puede revisar:
  - cuenta el primer idioma de la lista de preferencias del navegador (CL17);
  - la tarjeta "Idioma" guarda al elegir, sin botón "Guardar", y si falla vuelve a la opción anterior (CL18);
  - con la letra grande, el monto pasa debajo del selector de moneda (CL24);
  - el título de la pestaña sigue siendo solo "Guantera", así que CA16 se cumple sin cambiarlo;
  - el redondeo de un medio exacto de milla, hacia arriba (CL22);
  - cambiar el idioma no suma eventos al registro de actividad.
- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`
