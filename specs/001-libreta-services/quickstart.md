# Quickstart: validar Guantera v1

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Contratos**: [ui](./contracts/ui.md), [storage](./contracts/storage.md), [libreta-pdf](./contracts/libreta-pdf.md)

Esta guía comprueba que la feature funciona usando la app, como lo haría el dueño (principio 4). No repite los escenarios de la spec: los nombra por su código (CA, CL, SC).

## Requisitos

- Node.js 22 (`.nvmrc`) y npm 10.
- Docker con Compose, para V10 y para revisar la imagen de producción.
- Chrome de escritorio con DevTools. También Firefox y Edge.
- El celular de referencia: un Samsung Galaxy A14 o un Moto G23 con Chrome actualizado y depuración USB activada (`chrome://inspect`).
- Un iPhone con Safari, para VoiceOver y para la descarga en iOS.
- La PC y los celulares en la misma red Wi-Fi.

## Puesta en marcha

```bash
npm ci
npm run dev
```

- En la PC: `http://localhost:3000`.
- En el celular: `http://<IP-de-la-PC>:3000`. Vite escucha en `0.0.0.0`.

## Controles automáticos

| Comando | Resultado esperado |
|---------|--------------------|
| `npm run lint` | Sin errores. También falla si hay algún comentario (principio 6) o algún uso de `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` o `sendBeacon` (FR-015) |
| `npm run type-check` | Sin errores |
| `npm test` | Todos los tests pasan |
| `npm run test:coverage` | Cobertura de 70 % o más en branches, functions, lines y statements |
| `npm run build` | Genera `dist/` sin errores |
| `docker compose -f prod.docker-compose.yml up --build` | La imagen se construye, el healthcheck pasa y Guantera abre en `http://localhost:3000` |

## Datos de prueba: 100 services

Para V5 y V11: abrí Guantera, registrá cualquier patente y ejecutá esto en la consola de DevTools. En el celular, usá la consola de `chrome://inspect`. Después recargá la página.

```js
localStorage.setItem("guantera", JSON.stringify({
  plate: "AB 123 CD",
  nextId: 101,
  records: Array.from({ length: 100 }, (_, i) => {
    const d = new Date(2018, 0, 1 + i * 20);
    const p = (n) => String(n).padStart(2, "0");
    return {
      id: i + 1,
      date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
      km: 5000 + i * 5000,
      workDone: "Cambio de aceite y filtro de aceite\nRevisión de frenos y luces",
      costCents: i % 3 === 0 ? null : 8500000 + i * 100,
    };
  }),
}));
```

## Escenarios de validación

Cada escenario se hace en el celular y en la computadora (SC-004), salvo que diga otra cosa.

| # | Qué se comprueba | Cómo | Resultado esperado |
|---|------------------|------|--------------------|
| V1 | User Story 1 (CA1–CA4, CA19, RF2) | En una ventana sin datos, probá las patentes de los escenarios 1 a 6, incluidas `ab-123-cd`, `AB 12 CD` y el campo vacío | Lo que dicen los escenarios. Con una patente válida aparecen la patente, Cargar service y el aviso de RF11. No existe ninguna opción para agregar otro vehículo |
| V2 | User Story 2 (CA5–CA9, CL7, CL14–CL18, CL27) | Hacé los escenarios 1 a 12. Probá también las fechas, kilometrajes y costos de los ejemplos de [data-model.md](./data-model.md#reglas-de-validación) | Cada caso da el mensaje exacto de la spec, al lado de su campo. Con varios errores aparecen todos a la vez. La fecha arranca vacía. "Cambio de aceite 🚗" da el mensaje de CL27 |
| V3 | Límites de "Qué se hizo" (CL8, CL19, CL20, CL26) | Escribí hasta 500 caracteres. Pegá un texto de 600 caracteres. Escribí 20 renglones y tocá Enter. Pegá 25 renglones. Guardá un texto con saltos de línea | No deja pasar de 500 caracteres ni de 20 renglones. Al pegar quedan los primeros 500 caracteres o los primeros 20 renglones. Se ve "Máximo 500 caracteres." o "Máximo 20 renglones.". Los saltos de línea se respetan en la lista |
| V4 | User Story 3 (RN6, CL5, CL9, CL21) | Cargá los tres services de RN6 en el orden 45.200, 30.000, 45.000. Después cargá uno con una fecha anterior a todos. Después cargá dos con la misma fecha y el mismo kilometraje | La lista queda 45.200 → 45.000 → 30.000 y el más antiguo va último. De los dos iguales, el que se cargó primero queda último en la lista |
| V5 | User Story 4 (CA13–CA16, CA21, CL10, SC-006) | Descargá la libreta con 0, 1, 3 y 100 services (datos de prueba). Abrí cada PDF en el visor del celular y en el de la PC | Con 0 services aparece "Todavía no cargaste ningún service." y no se descarga nada. Con 1, 3 y 100 services hay 2, 4 y 101 hojas A5 verticales. El archivo es `guantera-AB123CD.pdf` y cada hoja tiene el contenido de [contracts/libreta-pdf.md](./contracts/libreta-pdf.md). La portada dice "1 service registrado" o "3 services registrados". El pie dice "Página X de Y". Sin costo se ve "—". Mientras se arma se ve "Armando la libreta…" y el botón no responde |
| V6 | CL20 en la libreta | Guardá un "Qué se hizo" de 500 caracteres en 20 renglones, y otro de 481 "@" con 19 saltos de línea. Descargá | Cada texto entra completo y legible en su hoja, sin pasar a otra |
| V7 | User Story 5 (CA11, CA12, CL9) | Hacé los escenarios 1 a 6 y descargá la libreta después | La lista y la libreta muestran los cambios. La confirmación dice "¿Eliminar el service del 15/03/2026 a 45.000 km? No se puede deshacer." La numeración de la libreta se ajusta |
| V8 | User Story 6 (CA17, CA18, CL3) | Hacé los escenarios 1 a 5 | Corregir la patente conserva los services y la libreta pasa a llamarse `guantera-AC456DE.pdf`. Con un formato inválido queda la patente anterior. Eliminar el vehículo vuelve a pedir una patente |
| V9 | Datos y dispositivos (CA10, CA22, CL11, CL13, CL22, CL23, SC-003) | (a) Cerrá y volvé a abrir el navegador. (b) Abrí Guantera en otro dispositivo y en una ventana de incógnito. (c) Abrí dos pestañas, guardá un service en cada una y recargá las dos. (d) En Chrome, bloqueá los datos de sitio para Guantera (Configuración → Privacidad → Cookies y datos de sitios) y tratá de guardar | (a) Todo sigue ahí. (b) No se ven los datos. (c) Están los dos services, y la otra pestaña los muestra sin recargar. (d) Aparece "No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador." y no se muestra nada como guardado |
| V10 | FR-015: nada sale del dispositivo | Con la imagen Docker, abrí DevTools → Red, con "Conservar registro" activado. Abrí Guantera, registrá la patente, cargá, editá y eliminá un service y descargá la libreta. Revisá la consola y los headers de la respuesta de `index.html` | Al abrir, solo hay pedidos al origen de Guantera (`index.html`, JS, CSS y favicon). Después no hay ningún pedido de red; la descarga aparece como `blob:`. Ningún pedido va a otros dominios. La consola no muestra violaciones de CSP. La respuesta tiene el header `Content-Security-Policy` con `connect-src 'none'` |
| V11 | SC-001 y SC-002 (celular de referencia) | (a) Con Guantera cerrada, cronometrá desde que la abrís hasta que ves en la lista un service recién cargado. (b) Con los 100 services de prueba, cronometrá desde que tocás Descargar libreta hasta que el archivo termina de bajar | (a) Menos de 1 minuto. (b) Menos de 10 segundos, con las 101 hojas |
| V12 | Accesibilidad (FR-020, SC-005, SC-008) | (a) En la PC, hacé todo solo con el teclado (Tab, Enter, Esc): registrar y corregir la patente, cargar, editar y eliminar un service, eliminar el vehículo y descargar la libreta. (b) Hacé lo mismo con TalkBack en Android y con VoiceOver en iPhone. (c) Poné la letra del sistema al 200 % y la ventana a 320 px de ancho (DevTools → modo dispositivo). (d) Corré Lighthouse → Accesibilidad | (a) y (b) Todo se puede hacer. El foco se ve siempre, y los errores y "Armando la libreta…" se anuncian. (c) No se corta ni se tapa ningún texto ni botón, y no hay scroll de costado. (d) Sin fallas de contraste ni de nombres accesibles |
| V13 | SC-007: quien recibe la libreta | Mandá el PDF por WhatsApp o por mail y abrilo en otro celular y en otra computadora, sin Guantera | En cada service se leen la fecha, el kilometraje, qué se hizo y el costo |
| V14 | Navegadores (Assumptions) | Repetí V2, V5 y V9(a) en Safari de iPhone y de Mac, en Firefox y en Edge | Mismo resultado. En iPhone, la libreta se abre en la vista previa y se puede guardar en Archivos o compartir |
