# Quickstart: validar Guantera v4

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Contratos**: [ui](./contracts/ui.md), [api](./contracts/api.md), [libreta](../001-libreta-services/contracts/libreta-pdf.md) · **Base**: quickstart de [v3](../003-varios-vehiculos/quickstart.md), [v2](../002-cuentas-sincronizacion/quickstart.md) y [v1](../001-libreta-services/quickstart.md)

Esta guía comprueba que la feature funciona usando la app, como lo haría el dueño (principio 4). No repite los escenarios de la spec: los nombra por su código (CA, CL, SC, RN). También dice cómo hacer, sobre v4, las verificaciones que quedaron pendientes de 003.

## Requisitos y puesta en marcha

Los de [v3](../003-varios-vehiculos/quickstart.md#requisitos-y-puesta-en-marcha), y además:

- un iPhone y una Mac con Safari, y el celular de referencia (Galaxy A14 o Moto G23 con Chrome);
- un dispositivo que se pueda poner en inglés y en modo oscuro (CL20, CL26);
- Lighthouse y axe DevTools en Chrome;
- un lector de PDF que muestre las fuentes (Acrobat Reader: Archivo → Propiedades → Fuentes) o `pdffonts` de Poppler.

```bash
cp .env.example .env
docker compose -f dev.docker-compose.yml up --build
```

Guantera queda en `http://localhost:3000` y los emails en `http://localhost:8025`. No hay migración nueva.

## Controles automáticos

Los de [v3](../003-varios-vehiculos/quickstart.md#controles-automáticos), con estos cambios:

| Comando                                                                     | Resultado esperado                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:coverage` en `server/`                                        | Todo pasa con 70 % o más. `GET /api/me` trae `lastRecord` con el desempate de RN12, y la cantidad de consultas no cambia con 0, 1 y 20 vehículos de 100 services ([research R20](./research.md#r20-pruebas))                                              |
| `npm run test:coverage` en `client/`                                        | Todo pasa con 70 % o más, con jest-axe en las pantallas, ventanas, confirmaciones y estados. Incluye el test del bug de T076 de v3, y la libreta con las tipografías reales: cobertura de glifos y el peor caso de "Qué se hizo" con las medidas de Inter |
| `npm run build` en `client/`                                                | Los cinco `.woff2` quedan en `dist/assets/` con hash en el nombre. Anotá el peso con gzip del chunk inicial y del de la libreta, que tiene que seguir fuera del inicial (research R19)                                                                    |
| `npm run lint` en `client/`                                                 | Sin errores: nadie fuera de `apiService.ts` usa `fetch`, y no hay comentarios                                                                                                                                                                             |
| `nplus1 scan`                                                               | Sigue como en v3 (T069): si no ve las rutas de `/api`, el N+1 lo controlan ESLint y los tests que cuentan consultas                                                                                                                                       |
| El resto (type-check, compose de producción, paso "Sin comentarios…" de CI) | Igual que en v3. `fonts.css` y los `.css` nuevos no tienen comentarios                                                                                                                                                                                    |

## Datos de prueba

- **Cuentas**: creá desde Guantera y confirmá con Mailpit `ana@mail.com` (sin vehículos) y `beto@mail.com` (sin vehículos).
- **Cinco vehículos de Ana**, en una sola sentencia que también sube el contador (nunca insertes en `vehicles` sin subirlo):

  ```sql
  WITH a AS (SELECT id FROM accounts WHERE email = 'ana@mail.com'),
  ins AS (
    INSERT INTO vehicles (account_id, plate, request_id)
    SELECT a.id, p, gen_random_uuid()
    FROM a, unnest(ARRAY['AB 123 CD', 'AC 456 EF', 'A 123 BCD', 'AD 100 AA', 'AF 999 AA']) AS p
    RETURNING account_id
  )
  UPDATE accounts SET vehicle_count = vehicle_count + (SELECT count(*) FROM ins)
  WHERE id = (SELECT id FROM a);
  ```

- **AB 123 CD con 2 services** (User Story 3, escenarios 1 y 2; CA6):

  ```sql
  INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents)
  SELECT v.id, gen_random_uuid(), s.d::date, s.k, s.w, s.c
  FROM vehicles v JOIN accounts a ON a.id = v.account_id,
  (VALUES ('2026-03-15', 45000, 'Cambio de aceite y filtro', 8500000),
          ('2026-01-10', 30000, 'Rotación de cubiertas', 950000)) AS s(d, k, w, c)
  WHERE a.email = 'ana@mail.com' AND v.plate = 'AB 123 CD';
  ```

- **AC 456 EF con 12 services** de 2026 y 2024, sin 2025, dos de 2026 con "aceite" (User Story 4; CA24; CL14): la misma sentencia con `v.plate = 'AC 456 EF'` y estas filas:

  ```sql
  ('2026-06-20', 60000, 'Cambio de aceite y filtro de aire', 9200000),
  ('2026-04-02', 57000, 'Alineación y balanceo', 4500000),
  ('2026-03-15', 55000, 'Cambio de aceite', 7800000),
  ('2026-02-10', 53000, 'Lavado de motor', NULL),
  ('2026-01-05', 51000, 'Revisión de frenos', 3000000),
  ('2024-11-30', 40000, 'Cambio de batería', 12000000),
  ('2024-10-12', 38000, 'Caño de escape soldado', 2500000),
  ('2024-08-01', 35000, 'Cambio de correa de distribución', 25000000),
  ('2024-06-15', 32000, 'Rotación de cubiertas', NULL),
  ('2024-04-20', 30000, 'Cambio de lámparas', 800000),
  ('2024-02-11', 28000, 'Service de 30.000 km', 15000000),
  ('2024-01-08', 25000, 'Cambio de escobillas', 600000)
  ```

- **A 123 BCD** queda sin services (CA21, CA32, CL2).
- **AD 100 AA con 100 services y AF 999 AA con 1.000** (CA37, SC-001, SC-002, CL15, CL18), con textos variados:

  ```sql
  INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents)
  SELECT v.id, gen_random_uuid(), date '2018-01-01' + i * 20, 5000 + i * 500,
         (ARRAY['Cambio de aceite y filtro', 'Rotación de cubiertas', 'Cambio de correa de distribución', 'Revisión de frenos'])[i % 4 + 1] || ' N.º ' || i,
         CASE WHEN i % 3 = 0 THEN NULL ELSE 8500000 + i * 100 END
  FROM vehicles v JOIN accounts a ON a.id = v.account_id, generate_series(0, 99) AS i
  WHERE a.email = 'ana@mail.com' AND v.plate = 'AD 100 AA';
  ```

  Para AF 999 AA, la misma con `generate_series(0, 999)`, `date '2018-01-01' + i * 2` y `v.plate = 'AF 999 AA'`.

- **Beto con 20 vehículos de 100 services** (máximo de 20, SC-003, SC-010): la sentencia de los vehículos con `generate_series(0, 19)` y las patentes `chr(65 + i) || 'Z ' || lpad(i::text, 3, '0') || ' ZZ'`, como en [v3](../003-varios-vehiculos/quickstart.md#datos-de-prueba), y la de 100 services sin filtrar por patente y con `a.email = 'beto@mail.com'`.
- **Enlace vencido** (User Story 7, escenarios 8 y 9): la sentencia de [v2](../002-cuentas-sincronizacion/quickstart.md#datos-de-prueba) para adelantar el vencimiento, o usar dos veces el mismo enlace.

## Escenarios de validación

Cada escenario se hace en el celular y en la computadora, salvo que diga otra cosa. "Dos dispositivos" son el celular y la computadora con la misma cuenta; en desarrollo también sirven dos navegadores.

| #   | Qué se comprueba                                                                                             | Cómo                                                                                                                                                                                                                                                                                                                                                                                                            | Resultado esperado                                                                                                                                                                                                                                                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V1  | User Story 1: cargar desde el celular (CA1, CA7, CA15, CA18–CA20, CA30, CL11, CL12, CL19, CL20)              | Solo en el celular de referencia y en el iPhone. Hacé los escenarios 1 a 9. Para el 4 y CL20, poné el teléfono en inglés. Para el 5, elegí mañana en el calendario; para CL19, también una fecha de 1899. Para el 8, DevTools remoto con "Slow 4G". Para el 9, Chrome DevTools a 320 px por todas las pantallas y ventanas                                                                                      | Los resultados de los escenarios, con los textos exactos. El calendario se abre sin teclado, y la fecha se ve DD/MM/AAAA en español y en inglés. Las fechas fuera de rango dan su mensaje de RN2 de v1 al tocar Guardar. Dos toques guardan un solo service, y "Service guardado." se va a los 3 s. Sin desplazamiento de costado y con botones de 44 px o más       |
| V2  | User Story 2: borrar sin confundirlo (CA2, CA3, CA13, CA16, CA33, RN8, CL18, CL28, SC-004)                   | Hacé los escenarios 1 a 10. Contá en cada pantalla, ventana y confirmación los botones azules con fondo y los rojos. Para el 7 y CL18, eliminá A 123 BCD sin services, con 1 service y AF 999 AA (cancelando). Para el 9, en cada confirmación: Cancelar, Escape, Atrás del navegador, Atrás de Android y el gesto de Atrás del iPhone; después actualizá con una abierta                                       | Como mucho un azul con fondo por pantalla o ventana, y rojos solo los de eliminar. Los textos de RN8 para 0, 1, 5 y 1.000 ("sus 1.000 services"). Todas las formas de cerrar dejan todo igual, en la misma pantalla: Atrás no sale de la pantalla del vehículo. Al actualizar, la confirmación no vuelve. En el celular, tarjeta centrada con "Eliminar" arriba      |
| V3  | User Story 3: buscar (CA23, CA24, CA27, CA37, CL1, CL2, CL4, CL8, CL13, CL14, SC-001)                        | Con AB 123 CD y AC 456 EF, hacé los escenarios 1 a 9. Probá también "rotacion", "cano", "cambio aceite" con varios espacios, "aceite correa" y solo espacios. Para el 8, cargá un "Qué se hizo" de 500 caracteres en 20 renglones. Para SC-001, en AD 100 AA buscá "correa"                                                                                                                                     | Los resultados y contadores de los escenarios. "rotacion" y "cano" encuentran; "aceite correa", no. Solo espacios: todo, sin contador. El texto largo se ve completo en su tarjeta. En SC-001, el primer resultado es el más reciente                                                                                                                                |
| V4  | User Story 4: los services de un año (CA25, CA26, CA28, CA29, CL3, CL5, CL15, CL16, CL27)                    | Con AC 456 EF, hacé los escenarios 1 a 8 (para el 3 y el 5, agregá un service de 2025 con "aceite"). Para CL15, en AF 999 AA buscá "N.º 99" (da 2 o más), y en un vehículo con 1 service elegí su año. Para CL27, abrí y cerrá una ventana con filtros activos. Para CA28, abrí el PDF                                                                                                                          | Sin 2025 hasta agregarlo. "Mostrando 2 de 12 services" y después "2 de 13". El filtro vuelve a "Todos los años" al eliminar o mover a otro año el único service del año elegido. "… de 1.000 services" con punto de miles y "Mostrando 1 de 1 service". La ventana no limpia los filtros; salir del vehículo y actualizar, sí. La libreta tiene los 12 o 13 services |
| V5  | User Story 5: último service (CA21, CA22, CL6, CL7, CL17)                                                    | Hacé los escenarios 1 a 6 con AB 123 CD y A 123 BCD. Para CL7, agregá un service del 15/03/2026 a 45.200 km                                                                                                                                                                                                                                                                                                     | "Último: 15/03/2026 · 45.200 km". A 123 BCD dice "Sin services", sin "Último". El último de la tarjeta y de la pantalla es siempre el primero de la lista, también después de editar y eliminar, y no cambia con filtros                                                                                                                                             |
| V6  | User Story 6: la computadora (CA4–CA6, CA9–CA12, CA14, CA15, CL9, CL21, CL22, FR-005)                        | En Chrome, Firefox y Safari de Mac, hacé los escenarios 1 a 13. Para CA12, achicá la ventana por debajo de 1.024 y de 640 px. Para CL9, una cuenta con un email de 60 caracteres. Para CL21, tocá el fondo de cada ventana con algo escrito. Para CL22, actualizá con cada ventana abierta y abrí su dirección en otra pestaña. Para el 11, la opción de tamaño de letra del navegador en "Grande" (no el zoom) | Tres, dos y una tarjetas por fila. El email cortado con "…", sin tapar "Cerrar sesión". El fondo no cierra la ventana; Escape y Cancelar la cierran sin preguntar. Actualizar vuelve a abrir la ventana sobre su pantalla. Con "Grande", el texto, los botones y los espacios crecen y nada se superpone. Los montos de AB 123 CD terminan en la misma columna       |
| V7  | User Story 7: avisos, carga y estados (CA8, CA17, CA31, CA32, CA34, FR-014–FR-016, FR-018, CL10, CL23, CL24) | Hacé los escenarios 1 a 13. Para el 3 y CL23, "Slow 4G": pasá de "Mis vehículos" a un vehículo, y abrí directo la dirección de otro. Para el 7, "Offline". Para el 10, activá "reducir el movimiento" en el sistema. Para el 13 (bug de T076 de v3), con dos dispositivos: eliminá un service en uno mientras lo editás en el otro, Guardar y "← Mis vehículos"                                                 | Cada aviso con su texto, que reemplaza al anterior y se va a los 3 s. Tarjetas grises, nunca la pantalla en blanco: la patente se ve al venir de "Mis vehículos" y es gris al entrar directo. Los tres mensajes fijos, en rojo hasta la próxima acción. "← Mis vehículos" llega en un toque. Con "reducir el movimiento", sin transiciones                           |
| V8  | User Story 8: la libreta (CA35, CA36, RN16, SC-009)                                                          | Descargá las libretas de A 123 BCD (no tiene que haber botón), con 1, 3 y 100 services, y la del service de 500 caracteres en 20 renglones. Abrilas en un celular y una computadora que no tengan Inter ni Barlow Semi Condensed. Revisá las fuentes con Acrobat Reader o `pdffonts`                                                                                                                            | "Preparando libreta…" y el botón no responde mientras arma. Las fuentes son Inter y Barlow Semi Condensed, incrustadas. Títulos en azul patente, la patente como chapa con su franja azul, hojas blancas. El contenido es el de v1 y el texto largo entra en su hoja. La de 100 services, en menos de 3 s en el celular de referencia                                |
| V9  | Sistema visual (CA1–CA3, SC-004, SC-005, CL26, RN1, RN2, RN4)                                                | (a) Lighthouse y axe DevTools en cada pantalla, ventana y estado. (b) El cuentagotas de DevTools sobre fondos, bordes, textos y botones. (c) El dispositivo en modo oscuro. (d) DevTools → Computed → Rendered Fonts en títulos, textos, números y patentes                                                                                                                                                     | (a) Sin fallas de contraste. (b) Solo los colores de RN1, salvo el calendario y la lista de años. (c) Guantera y sus controles siguen en claro. (d) "Guantera" y las chapas en Barlow Semi Condensed, y el resto, títulos incluidos, en Inter                                                                                                                        |
| V10 | Accesibilidad (FR-019, SC-006, SC-007, CL25)                                                                 | (a) Toda la app solo con el teclado en la computadora, incluidas las ventanas, las confirmaciones, la búsqueda, el filtro y los avisos. (b) Lo mismo con TalkBack y con VoiceOver. (c) A 320 px con la letra al 200 % (en Chrome de Android, Accesibilidad → Tamaño del texto). (d) Gestores de contraseñas de Chrome y Safari con "Mostrar" adentro del campo                                                  | (a) El anillo azul siempre visible (blanco en el encabezado); el foco queda en la ventana y vuelve al botón que la abrió. (b) Se anuncian los nombres, "Cargando…", los avisos, los mensajes fijos, el contador y los textos de espera. (c) Nada cortado ni tapado, sin desplazamiento de costado, con botones de 44 px o más. (d) Siguen completando la contraseña  |
| V11 | Rendimiento en el celular de referencia (SC-002, SC-003, SC-008, SC-010)                                     | En el Galaxy A14 o el Moto G23 con Chrome y 4G, con Beto: (a) cronometrá desde el ícono hasta "Mis vehículos" con el último service de cada uno; (b) con Ana, escribí una búsqueda y elegí un año en AD 100 AA; (c) con Beto, desde que abrís Guantera hasta "Service guardado." en el último vehículo                                                                                                          | (a) Menos de 1 s. (b) Los resultados aparecen mientras escribís, en menos de 1 s. (c) Menos de 1 minuto                                                                                                                                                                                                                                                              |
| V12 | Prueba de 1.000 dueños (SC-003, RN17)                                                                        | V10 de [v3](../003-varios-vehiculos/quickstart.md#escenarios-de-validación) con el script de k6 de esta rama, en el entorno armado como producción                                                                                                                                                                                                                                                              | Lo mismo que en v3, con `checks` = 100 % también en el chequeo nuevo de `lastRecord`                                                                                                                                                                                                                                                                                 |
| V13 | Tipografías sin terceros (FR-021)                                                                            | En el entorno armado como producción, DevTools → Red: abrí Guantera, recorré las pantallas y descargá una libreta. Mirá la consola                                                                                                                                                                                                                                                                              | Las tipografías salen del mismo dominio (`/assets/…woff2`) y no hay pedidos a otros dominios. La libreta no pide nada aparte del vehículo. La consola no muestra violaciones de la CSP                                                                                                                                                                               |
| V14 | SC-011: criterios de v1–v3 que siguen vigentes                                                               | V1–V13 del [quickstart de v3](../003-varios-vehiculos/quickstart.md#escenarios-de-validación) con la tabla de abajo                                                                                                                                                                                                                                                                                             | Todo da lo mismo que en v3, con el aspecto de v4                                                                                                                                                                                                                                                                                                                     |

### Cómo leer los escenarios de v3 en v4

| En v3 dice                                                                                | En v4 se hace                                                                                                                                                    |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Volver a Mis vehículos                                                                    | "← Mis vehículos". Atrás del navegador desde "Mis vehículos" vuelve al vehículo ([research R9](./research.md#r9--mis-vehículos-siempre-en-un-toque-fr-018-cl24)) |
| Cargar service                                                                            | "Agregar service"                                                                                                                                                |
| Las pantallas Agregar vehículo, Corregir patente, formulario de service y Eliminar cuenta | Ventanas sobre su pantalla, con la misma dirección                                                                                                               |
| "AB 123 CD · 5 services"                                                                  | La tarjeta de vehículo con la chapa, "5 services" y el último service                                                                                            |
| "Entraste como [email]", Cerrar sesión y Eliminar cuenta arriba                           | El email en el encabezado (solo en la computadora), "Cerrar sesión" en el encabezado y "Eliminar cuenta" al final                                                |
| "Cargando…"                                                                               | Tarjetas grises; el lector de pantalla sigue diciendo "Cargando…"                                                                                                |
| "No se pudo cargar. Revisá tu conexión e intentá de nuevo."                               | El estado "No se pudo cargar." con "Revisá tu conexión." y Reintentar                                                                                            |
| "Armando la libreta…" y Descargar libreta sin services                                    | "Preparando libreta…" en el botón. Sin services, el botón no está                                                                                                |
| Las confirmaciones para eliminar un service o el vehículo                                 | Los textos de RN8                                                                                                                                                |
| Eliminar el vehículo vuelve a "Mis vehículos" sin mensaje                                 | Vuelve con el aviso "Vehículo eliminado."                                                                                                                        |
| "No encontramos lo que buscás." con Volver a Mis vehículos                                | El estado con "Puede que se haya eliminado." e "Ir a Mis vehículos"                                                                                              |
| "El enlace venció. Pedí uno nuevo."                                                       | "Este enlace ya no sirve", con "Pedir un enlace nuevo" o "Iniciar sesión"                                                                                        |

## Verificaciones que vienen de 003

Las tareas manuales que quedaron pendientes al cerrar 003 ([tasks.md de v3](../003-varios-vehiculos/tasks.md), Fase 9), con las de v2 y v1 que incluyen, se hacen sobre v4:

| Tarea de 003 | En v4                                                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T069         | `nplus1 scan` de Controles automáticos. Si sigue sin ver las rutas de `/api`, queda anotado como en v3                                                                                                                                                             |
| T077         | V1–V8 de v3 (dentro de V14) y V1–V7 de esta guía en el celular de referencia y en la computadora, con dos dispositivos reales y "Slow 4G" y "Offline" reales                                                                                                       |
| T078         | V14 con las libretas de 0, 1, 3 y 100 services (T167 de v2, T096 de v1), más V8 de esta guía                                                                                                                                                                       |
| T079         | V9 de v2 en producción (T168 de v2), con los headers de `/api/vehicles/<id>`, más V13 de esta guía (CSP con `font-src 'self'`)                                                                                                                                     |
| T080         | V10 de v2 con el SMTP real en Gmail y Outlook (T169 de v2): los enlaces abren L4 y L6 sin nada pegado al token, y un enlace usado muestra "Este enlace ya no sirve"                                                                                                |
| T081         | V11 de v2 con la tabla de v3 (T170 de v2, T098 de v1), más V11 de esta guía                                                                                                                                                                                        |
| T082         | V12 de esta guía (T171 de v2): la prueba de 1.000 dueños mide "Mis vehículos" con el último service                                                                                                                                                                |
| T083         | V13 de v2 en producción con `BACKUP_ENABLED=true` y V12 de v3 (T172 de v2)                                                                                                                                                                                         |
| T084         | V14 de v2 con Uptime Kuma (T173 de v2)                                                                                                                                                                                                                             |
| T085         | V15 de v2 después de V1–V5 de esta guía (T174 de v2): el registro de actividad sigue sin patentes, services ni búsquedas                                                                                                                                           |
| T086         | V16 de v2 sobre las pantallas de v4 (T175 de v2, T099 de v1), más V9 y V10 de esta guía. En el celular, Safari y Firefox, el `<h1>` no muestra el anillo al llegar a cada pantalla y en los campos el anillo queda separado del borde (comprobación de T178 de v2) |
| T087         | V17 de v2 con una libreta de cada vehículo (T176 de v2, T100 de v1), más V8 de esta guía                                                                                                                                                                           |
| T088         | Revisión de la línea de FR-011 de v2 por alguien que sepa de la ley 25.326, antes de publicar (T177 de v2). Si cambia el texto, se cambia primero en la spec                                                                                                       |
| T089         | Comprobación de T004 de v2 al commitear: un archivo mal formateado en `client/` y otro en `server/` se corrigen en el pre-commit                                                                                                                                   |
