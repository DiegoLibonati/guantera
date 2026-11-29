import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  scenarios: {
    owners: { executor: "constant-vus", vus: 1000, duration: "10m" },
  },
  thresholds: {
    "http_req_duration{action:login}": ["p(95)<1000"],
    "http_req_duration{action:list}": ["p(95)<1000"],
    "http_req_duration{action:create}": ["p(95)<1000"],
    "http_req_duration{action:edit}": ["p(95)<1000"],
    "http_req_duration{action:delete}": ["p(95)<1000"],
    "http_req_duration{action:logbook}": ["p(95)<3000"],
    http_req_failed: ["rate==0"],
    checks: ["rate==1"],
  },
};

const BASE_URL = __ENV.BASE_URL;
const PASSWORD = __ENV.LOAD_PASSWORD;
const PAUSE_SECONDS = 30;
const JSON_HEADERS = { "Content-Type": "application/json" };

let vehicleId = null;

const ownerNumber = () => __VU - 1;

const ownerEmail = () => `carga-${String(ownerNumber()).padStart(4, "0")}@guantera.test`;

const ownerPlate = () => `AA ${String(ownerNumber()).padStart(3, "0")} AA`;

const isOwnData = (response) => {
  if (response.status !== 200) return false;
  const body = response.json();
  const own =
    body.email === ownerEmail() &&
    body.vehicle !== null &&
    body.vehicle.plate === ownerPlate() &&
    (vehicleId === null || body.vehicle.id === vehicleId);
  if (own) vehicleId = body.vehicle.id;
  return own;
};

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
  check(list, { "la lista es del dueño": isOwnData });
  sleep(PAUSE_SECONDS);

  const created = http.post(
    `${BASE_URL}/api/vehicles/${vehicleId}/services`,
    JSON.stringify({
      requestId: crypto.randomUUID(),
      ...recordBody(123000, "Service de la prueba"),
    }),
    withJson("create")
  );
  check(created, { "cargar responde 201": (response) => response.status === 201 });
  const serviceId = created.status === 201 ? created.json().id : 0;
  sleep(PAUSE_SECONDS);

  const edited = http.put(
    `${BASE_URL}/api/vehicles/${vehicleId}/services/${serviceId}`,
    JSON.stringify(recordBody(124000, "Service de la prueba, editado")),
    withJson("edit")
  );
  check(edited, { "editar responde 200": (response) => response.status === 200 });
  sleep(PAUSE_SECONDS);

  const deleted = http.del(
    `${BASE_URL}/api/vehicles/${vehicleId}/services/${serviceId}`,
    null,
    tagOnly("delete")
  );
  check(deleted, { "eliminar responde 204": (response) => response.status === 204 });
  sleep(PAUSE_SECONDS);

  const logbook = http.get(`${BASE_URL}/api/me`, tagOnly("logbook"));
  check(logbook, { "la libreta es del dueño": isOwnData });
  sleep(PAUSE_SECONDS);
}
