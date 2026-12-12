import http from "k6/http";
import { check, sleep } from "k6";
import { Trend } from "k6/metrics";

const writeWithPage = new Trend("write_with_page", true);

export const options = {
  scenarios: {
    owners: { executor: "constant-vus", vus: 1000, duration: "10m" },
  },
  thresholds: {
    "http_req_duration{action:login}": ["p(95)<1000"],
    "http_req_duration{action:list}": ["p(95)<1000"],
    "http_req_duration{action:listPage}": ["p(95)<1000"],
    "http_req_duration{action:vehicle}": ["p(95)<1000"],
    "http_req_duration{action:vehiclePage}": ["p(95)<1000"],
    "http_req_duration{action:nextPage}": ["p(95)<1000"],
    "http_req_duration{action:search}": ["p(95)<1000"],
    "http_req_duration{action:year}": ["p(95)<1000"],
    "http_req_duration{action:create}": ["p(95)<1000"],
    "http_req_duration{action:edit}": ["p(95)<1000"],
    "http_req_duration{action:delete}": ["p(95)<1000"],
    "http_req_duration{action:addVehicle}": ["p(95)<1000"],
    "http_req_duration{action:deleteVehicle}": ["p(95)<1000"],
    "http_req_duration{action:mileage}": ["p(95)<1000"],
    "http_req_duration{action:logbook}": ["p(95)<3000"],
    "http_req_duration{action:profile}": ["p(95)<1000"],
    "http_req_duration{action:emailChange}": ["p(95)<1000"],
    "http_req_duration{action:passwordChange}": ["p(95)<1000"],
    "write_with_page{action:create}": ["p(95)<1000"],
    "write_with_page{action:edit}": ["p(95)<1000"],
    "write_with_page{action:delete}": ["p(95)<1000"],
    http_req_failed: ["rate==0"],
    checks: ["rate==1"],
  },
};

const BASE_URL = __ENV.BASE_URL;
const PASSWORDS = [__ENV.LOAD_PASSWORD, `${__ENV.LOAD_PASSWORD}-2`];
const PAUSE_SECONDS = 30;
const FULL_ACCOUNT_VEHICLES = 20;
const REGULAR_VEHICLES = 19;
const VEHICLES_PAGE_SIZE = 12;
const RECORDS_PAGE_SIZE = 10;
const BIG_VEHICLE_RECORDS = 1000;
const BIG_VEHICLE_PAGES = 100;
const SEARCH_QUERY = "aceite";
const SEARCH_MATCHES = 200;
const SEARCH_PREFIX = "Cambio de aceite";
const SEARCH_YEAR = 2020;
const JSON_HEADERS = { "Content-Type": "application/json" };
const ORIGIN_JSON_HEADERS = { "Content-Type": "application/json", Origin: BASE_URL };
const FIRST_PAGE = { page: 1, query: "", year: null };

let listed = [];

const ownerNumber = () => __VU - 1;

const ownerDigits = () => String(ownerNumber()).padStart(3, "0");

const ownerEmail = () => `carga-${String(ownerNumber()).padStart(4, "0")}@guantera.test`;

const changeEmail = () => `cambio-${String(ownerNumber()).padStart(4, "0")}@guantera.test`;

const passwordOf = (iteration) => PASSWORDS[iteration % PASSWORDS.length];

const hasOneVehicle = () => ownerNumber() % 2 === 0;

const addedPlate = () => `ZZ ${ownerDigits()} ZZ`;

const isOwnPlate = (plate) => plate.slice(3, 6) === ownerDigits();

const isAscending = (values) =>
  values.every((value, index) => index === 0 || values[index - 1] < value);

const isOwnList = (page) => (response) => {
  if (response.status !== 200) return false;
  const body = response.json();
  const seeded = body.vehicles.filter((vehicle) => vehicle.plate !== addedPlate());
  const added = body.vehicles.length - seeded.length;
  const own =
    body.email === ownerEmail() &&
    body.page === page &&
    body.vehicleCount === (hasOneVehicle() ? 1 : FULL_ACCOUNT_VEHICLES) + added &&
    body.vehicles.length <= VEHICLES_PAGE_SIZE &&
    isAscending(body.vehicles.map((vehicle) => vehicle.id)) &&
    body.vehicles.every((vehicle) => isOwnPlate(vehicle.plate));
  if (own) listed = [...listed, ...seeded];
  return own;
};

const hasLastRecord = (vehicle) =>
  "lastRecord" in vehicle &&
  (vehicle.recordCount === 0 ||
    (vehicle.lastRecord !== null &&
      typeof vehicle.lastRecord.date === "string" &&
      typeof vehicle.lastRecord.km === "number"));

const eachVehicleHasLastRecord = (response) =>
  response.status === 200 && response.json().vehicles.every(hasLastRecord);

const isBefore = (a, b) =>
  a.date > b.date || (a.date === b.date && (a.km > b.km || (a.km === b.km && a.id > b.id)));

const isListOrder = (records) =>
  records.every((record, index) => index === 0 || isBefore(records[index - 1], record));

const isOwnRecordsPage =
  (expected, page, extra = () => true) =>
  (response) => {
    if (response.status !== 200 || expected === undefined) return false;
    const body = response.json();
    return (
      body.id === expected.id &&
      body.plate === expected.plate &&
      body.page === page &&
      body.records.length <= RECORDS_PAGE_SIZE &&
      isListOrder(body.records) &&
      body.records.every((record) => record.workDone.endsWith(expected.plate)) &&
      extra(body)
    );
  };

const isOwnVehicle = (expected) => (response) => {
  if (response.status !== 200 || expected === undefined) return false;
  const body = response.json();
  return (
    body.id === expected.id &&
    body.plate === expected.plate &&
    body.records.every((record) => record.workDone.endsWith(expected.plate))
  );
};

const endsWithPlate = (expected) => (response) =>
  expected !== undefined && response.json().workDone.endsWith(expected.plate);

const recordBody = (km, workDone) => ({
  date: "2026-01-15",
  km,
  workDone,
  costCents: 1500000,
});

const withJson = (action) => ({ headers: JSON_HEADERS, tags: { action } });

const withOrigin = (action) => ({ headers: ORIGIN_JSON_HEADERS, tags: { action } });

const isOwnProfile = (response) => {
  if (response.status !== 200) return false;
  const body = response.json();
  return (
    body.email === ownerEmail() &&
    (body.pendingEmail === null || body.pendingEmail === changeEmail())
  );
};

const isOwnPendingEmail = (response) =>
  response.status === 202 && response.json().pendingEmail === changeEmail();

const visitProfile = () => {
  const profile = http.get(`${BASE_URL}/api/me/profile`, tagOnly("profile"));
  check(profile, { "Mi perfil es del dueño": isOwnProfile });
  sleep(PAUSE_SECONDS);

  const requested = http.post(
    `${BASE_URL}/api/me/email-changes`,
    JSON.stringify({ email: changeEmail(), password: passwordOf(__ITER) }),
    withOrigin("emailChange")
  );
  check(requested, { "pedir el cambio responde 202 con su buzón": isOwnPendingEmail });
  sleep(PAUSE_SECONDS);

  const changed = http.put(
    `${BASE_URL}/api/me/password`,
    JSON.stringify({ password: passwordOf(__ITER), newPassword: passwordOf(__ITER + 1) }),
    withOrigin("passwordChange")
  );
  check(changed, { "cambiar la contraseña responde 204": (response) => response.status === 204 });
  sleep(PAUSE_SECONDS);
};

const tagOnly = (action) => ({ tags: { action } });

const searchRecords = (vehicleId, view, action) =>
  http.post(`${BASE_URL}/api/vehicles/${vehicleId}/services/search`, JSON.stringify(view), {
    headers: ORIGIN_JSON_HEADERS,
    tags: { action },
  });

const withFreshPage = (action, vehicle, write) => {
  const response = write();
  const page = searchRecords(vehicle === undefined ? 0 : vehicle.id, FIRST_PAGE, "writePage");
  writeWithPage.add(response.timings.duration + page.timings.duration, { action });
  check(page, { "la página al día es del vehículo": isOwnRecordsPage(vehicle, 1) });
  return response;
};

const browseBigVehicle = (big) => {
  const bigId = big === undefined ? 0 : big.id;

  const first = searchRecords(bigId, FIRST_PAGE, "vehiclePage");
  check(first, {
    "el vehículo de 1.000 services tiene 100 páginas": isOwnRecordsPage(
      big,
      1,
      (body) =>
        body.recordCount === BIG_VEHICLE_RECORDS &&
        body.pageCount === BIG_VEHICLE_PAGES &&
        body.records.length === RECORDS_PAGE_SIZE
    ),
  });
  sleep(PAUSE_SECONDS);

  [2, 3].forEach((page) => {
    const next = searchRecords(bigId, { ...FIRST_PAGE, page }, "nextPage");
    check(next, { "la página siguiente es del vehículo": isOwnRecordsPage(big, page) });
    sleep(PAUSE_SECONDS);
  });

  const found = searchRecords(bigId, { ...FIRST_PAGE, query: SEARCH_QUERY }, "search");
  check(found, {
    "la búsqueda trae solo lo buscado": isOwnRecordsPage(
      big,
      1,
      (body) =>
        body.matchCount === SEARCH_MATCHES &&
        body.records.every((record) => record.workDone.startsWith(SEARCH_PREFIX))
    ),
  });
  sleep(PAUSE_SECONDS);

  const byYear = searchRecords(bigId, { ...FIRST_PAGE, year: SEARCH_YEAR }, "year");
  check(byYear, {
    "el filtro trae solo ese año": isOwnRecordsPage(
      big,
      1,
      (body) =>
        body.year === SEARCH_YEAR &&
        body.records.every((record) => record.date.startsWith(`${SEARCH_YEAR}-`))
    ),
  });
  sleep(PAUSE_SECONDS);
};

export default function ownerCycle() {
  if (__ITER === 0) sleep(Math.random() * 180);
  listed = [];

  const login = http.post(
    `${BASE_URL}/api/sessions`,
    JSON.stringify({ email: ownerEmail(), password: passwordOf(__ITER) }),
    withJson("login")
  );
  check(login, { "login responde 200": (response) => response.status === 200 });
  sleep(PAUSE_SECONDS);

  const list = http.get(`${BASE_URL}/api/me`, tagOnly("list"));
  check(list, {
    "la lista es del dueño": isOwnList(1),
    "cada vehículo trae lastRecord": eachVehicleHasLastRecord,
  });
  sleep(PAUSE_SECONDS);

  if (!hasOneVehicle()) {
    const second = http.get(`${BASE_URL}/api/me?page=2`, tagOnly("listPage"));
    check(second, {
      "la página 2 de la lista es del dueño": isOwnList(2),
      "cada vehículo de la página 2 trae lastRecord": eachVehicleHasLastRecord,
    });
    check(listed, {
      "las dos páginas traen los 20 vehículos": (vehicles) =>
        vehicles.length === FULL_ACCOUNT_VEHICLES,
    });
    sleep(PAUSE_SECONDS);
  }

  const vehicle = hasOneVehicle() ? listed[0] : listed[__ITER % REGULAR_VEHICLES];
  const vehicleId = vehicle === undefined ? 0 : vehicle.id;
  const plate = vehicle === undefined ? "" : vehicle.plate;

  let addedId = 0;
  if (hasOneVehicle()) {
    const added = http.post(
      `${BASE_URL}/api/vehicles`,
      JSON.stringify({ requestId: crypto.randomUUID(), plate: addedPlate() }),
      withJson("addVehicle")
    );
    check(added, { "agregar vehículo responde 201": (response) => response.status === 201 });
    addedId = added.status === 201 ? added.json().id : 0;
    sleep(PAUSE_SECONDS);
  }

  const opened = searchRecords(vehicleId, FIRST_PAGE, "vehicle");
  check(opened, { "la página del vehículo es del dueño": isOwnRecordsPage(vehicle, 1) });
  sleep(PAUSE_SECONDS);

  const mileageKm = 100000 + (__ITER % 1000) * 100;
  const mileage = http.put(
    `${BASE_URL}/api/vehicles/${vehicleId}/mileage`,
    JSON.stringify({ km: mileageKm, date: new Date().toISOString().slice(0, 10) }),
    withJson("mileage")
  );
  check(mileage, {
    "actualizar el kilometraje responde 200 con el número mandado": (response) =>
      response.status === 200 && response.json().km === mileageKm,
  });
  sleep(PAUSE_SECONDS);

  if (!hasOneVehicle()) browseBigVehicle(listed[FULL_ACCOUNT_VEHICLES - 1]);

  const created = withFreshPage("create", vehicle, () =>
    http.post(
      `${BASE_URL}/api/vehicles/${vehicleId}/services`,
      JSON.stringify({
        requestId: crypto.randomUUID(),
        ...recordBody(123000, `Service de la prueba ${plate}`),
      }),
      withJson("create")
    )
  );
  check(created, {
    "cargar responde 201": (response) => response.status === 201,
    "el service cargado es del vehículo": endsWithPlate(vehicle),
  });
  const serviceId = created.status === 201 ? created.json().id : 0;
  sleep(PAUSE_SECONDS);

  const edited = withFreshPage("edit", vehicle, () =>
    http.put(
      `${BASE_URL}/api/vehicles/${vehicleId}/services/${serviceId}`,
      JSON.stringify(recordBody(124000, `Service de la prueba, editado ${plate}`)),
      withJson("edit")
    )
  );
  check(edited, {
    "editar responde 200": (response) => response.status === 200,
    "el service editado es del vehículo": endsWithPlate(vehicle),
  });
  sleep(PAUSE_SECONDS);

  const deleted = withFreshPage("delete", vehicle, () =>
    http.del(`${BASE_URL}/api/vehicles/${vehicleId}/services/${serviceId}`, null, tagOnly("delete"))
  );
  check(deleted, { "eliminar responde 204": (response) => response.status === 204 });
  sleep(PAUSE_SECONDS);

  const logbook = http.get(`${BASE_URL}/api/vehicles/${vehicleId}`, tagOnly("logbook"));
  check(logbook, { "la libreta es del vehículo": isOwnVehicle(vehicle) });
  sleep(PAUSE_SECONDS);

  if (hasOneVehicle()) {
    const removed = http.del(`${BASE_URL}/api/vehicles/${addedId}`, null, tagOnly("deleteVehicle"));
    check(removed, { "eliminar vehículo responde 204": (response) => response.status === 204 });
    sleep(PAUSE_SECONDS);
  }

  visitProfile();
}
