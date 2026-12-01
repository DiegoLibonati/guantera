import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  scenarios: {
    owners: { executor: "constant-vus", vus: 1000, duration: "10m" },
  },
  thresholds: {
    "http_req_duration{action:login}": ["p(95)<1000"],
    "http_req_duration{action:list}": ["p(95)<1000"],
    "http_req_duration{action:vehicle}": ["p(95)<1000"],
    "http_req_duration{action:create}": ["p(95)<1000"],
    "http_req_duration{action:edit}": ["p(95)<1000"],
    "http_req_duration{action:delete}": ["p(95)<1000"],
    "http_req_duration{action:addVehicle}": ["p(95)<1000"],
    "http_req_duration{action:deleteVehicle}": ["p(95)<1000"],
    "http_req_duration{action:logbook}": ["p(95)<3000"],
    http_req_failed: ["rate==0"],
    checks: ["rate==1"],
  },
};

const BASE_URL = __ENV.BASE_URL;
const PASSWORD = __ENV.LOAD_PASSWORD;
const PAUSE_SECONDS = 30;
const FULL_ACCOUNT_VEHICLES = 20;
const JSON_HEADERS = { "Content-Type": "application/json" };

let listed = [];

const ownerNumber = () => __VU - 1;

const ownerDigits = () => String(ownerNumber()).padStart(3, "0");

const ownerEmail = () => `carga-${String(ownerNumber()).padStart(4, "0")}@guantera.test`;

const hasOneVehicle = () => ownerNumber() % 2 === 0;

const addedPlate = () => `ZZ ${ownerDigits()} ZZ`;

const isOwnPlate = (plate) => plate.slice(3, 6) === ownerDigits();

const isOwnList = (response) => {
  if (response.status !== 200) return false;
  const body = response.json();
  const seeded = body.vehicles.filter((vehicle) => vehicle.plate !== addedPlate());
  const own =
    body.email === ownerEmail() &&
    seeded.length === (hasOneVehicle() ? 1 : FULL_ACCOUNT_VEHICLES) &&
    body.vehicles.every((vehicle) => isOwnPlate(vehicle.plate));
  if (own) listed = seeded;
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

const tagOnly = (action) => ({ tags: { action } });

export default function ownerCycle() {
  if (__ITER === 0) sleep(Math.random() * 180);

  const login = http.post(
    `${BASE_URL}/api/sessions`,
    JSON.stringify({ email: ownerEmail(), password: PASSWORD }),
    withJson("login")
  );
  check(login, { "login responde 200": (response) => response.status === 200 });
  sleep(PAUSE_SECONDS);

  const list = http.get(`${BASE_URL}/api/me`, tagOnly("list"));
  check(list, {
    "la lista es del dueño": isOwnList,
    "cada vehículo trae lastRecord": eachVehicleHasLastRecord,
  });
  sleep(PAUSE_SECONDS);

  const vehicle = hasOneVehicle() ? listed[0] : listed[__ITER % FULL_ACCOUNT_VEHICLES];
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

  const opened = http.get(`${BASE_URL}/api/vehicles/${vehicleId}`, tagOnly("vehicle"));
  check(opened, { "el vehículo es del dueño": isOwnVehicle(vehicle) });
  sleep(PAUSE_SECONDS);

  const created = http.post(
    `${BASE_URL}/api/vehicles/${vehicleId}/services`,
    JSON.stringify({
      requestId: crypto.randomUUID(),
      ...recordBody(123000, `Service de la prueba ${plate}`),
    }),
    withJson("create")
  );
  check(created, {
    "cargar responde 201": (response) => response.status === 201,
    "el service cargado es del vehículo": endsWithPlate(vehicle),
  });
  const serviceId = created.status === 201 ? created.json().id : 0;
  sleep(PAUSE_SECONDS);

  const edited = http.put(
    `${BASE_URL}/api/vehicles/${vehicleId}/services/${serviceId}`,
    JSON.stringify(recordBody(124000, `Service de la prueba, editado ${plate}`)),
    withJson("edit")
  );
  check(edited, {
    "editar responde 200": (response) => response.status === 200,
    "el service editado es del vehículo": endsWithPlate(vehicle),
  });
  sleep(PAUSE_SECONDS);

  const deleted = http.del(
    `${BASE_URL}/api/vehicles/${vehicleId}/services/${serviceId}`,
    null,
    tagOnly("delete")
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
}
