import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { Route, Routes, useLocation, useNavigate, useParams } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps } from "react-router";
import type { ApiResult } from "@/types/api";
import type { VehicleSummary } from "@/types/app";

import AddVehiclePage from "@/pages/AddVehiclePage/AddVehiclePage";

import { AccountRoute } from "@/router/AccountRoute";

import VehicleService from "@/services/vehicleService";

import { renderWithProvider } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockFullVehicleList,
  createMockMe,
  deferred,
} from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const plateInvalid =
  "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC.";
const plateTaken = "Ya tenés un vehículo con esa patente.";
const limitReached = "Llegaste al máximo de 20 vehículos.";
const saveError = "No se pudo guardar. Revisá tu conexión e intentá de nuevo.";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const ShowState = ({ name }: { name: string }): JSX.Element => {
  const location = useLocation();
  return (
    <p>
      {name} {JSON.stringify(location.state)}
    </p>
  );
};

const VehicleStub = (): JSX.Element => {
  const { vehicleId } = useParams();
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        void navigate(-1);
      }}
    >
      vehículo {vehicleId}
    </button>
  );
};

const renderPage = async (
  vehicles: VehicleSummary[] = createMockMe().vehicles,
  initialEntries: NonNullable<MemoryRouterProps["initialEntries"]> = ["/", "/vehiculos/nuevo"]
): Promise<RenderResult> => {
  mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(vehicles)));
  const result = renderWithProvider(
    <Routes>
      <Route path="/iniciar-sesion" element={<ShowState name="login" />} />
      <Route element={<AccountRoute />}>
        <Route path="/" element={<ShowState name="mis vehículos" />} />
        <Route path="/vehiculos/nuevo" element={<AddVehiclePage />} />
        <Route path="/vehiculos/:vehicleId" element={<VehicleStub />} />
      </Route>
    </Routes>,
    initialEntries
  );
  await screen.findByRole("heading", { level: 1, name: "Agregar vehículo" });
  return result;
};

const submit = async (plate: string): Promise<void> => {
  const user = userEvent.setup();
  if (plate !== "") await user.type(screen.getByLabelText("Patente"), plate);
  await user.click(screen.getByRole("button", { name: "Guardar" }));
};

describe("AddVehiclePage", () => {
  describe("rendering", () => {
    it("should focus the heading and configure the plate field", async () => {
      await renderPage();
      expect(screen.getByRole("heading", { level: 1, name: "Agregar vehículo" })).toHaveFocus();
      const input = screen.getByLabelText("Patente");
      expect(input).toHaveAttribute("autocapitalize", "characters");
      expect(input).toHaveAttribute("autocorrect", "off");
      expect(input).toHaveAttribute("spellcheck", "false");
      expect(input).toHaveAttribute("autocomplete", "off");
    });

    it("should not show the session bar", async () => {
      await renderPage();
      expect(screen.queryByText("Entraste como ana@mail.com")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument();
    });
  });

  describe("saving", () => {
    it.each(["AB 12 CD", ""])("should reject %p without a request (escenario 5)", async (plate) => {
      const { container } = await renderPage();
      await submit(plate);
      const input = screen.getByLabelText("Patente");
      expect(screen.getByText(plateInvalid)).toBeInTheDocument();
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveFocus();
      expect(mockedService.addVehicle).not.toHaveBeenCalled();
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should add the formatted plate and go to the vehicle with replace (escenario 3)", async () => {
      mockedService.addVehicle.mockResolvedValue(apiOk({ id: 7, plate: "AB 123 CD" }, 201));
      await renderPage();
      await submit("ab-123-cd");
      expect(mockedService.addVehicle).toHaveBeenCalledWith(
        expect.stringMatching(uuid),
        "AB 123 CD"
      );
      const vehicle = await screen.findByRole("button", { name: "vehículo 7" });
      const user = userEvent.setup();
      await user.click(vehicle);
      expect(await screen.findByText("mis vehículos null")).toBeInTheDocument();
    });

    it("should show saveError, keep the plate and reuse the requestId (CL18, R4)", async () => {
      mockedService.addVehicle.mockResolvedValueOnce(apiNetworkError());
      mockedService.addVehicle.mockResolvedValueOnce(apiOk({ id: 7, plate: "AB 123 CD" }));
      await renderPage();
      await submit("AB 123 CD");
      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent(saveError);
      });
      expect(screen.getByLabelText("Patente")).toHaveValue("AB 123 CD");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByRole("button", { name: "vehículo 7" })).toBeInTheDocument();
      const [first, second] = mockedService.addVehicle.mock.calls;
      expect(first?.[0]).toMatch(uuid);
      expect(second?.[0]).toBe(first?.[0]);
    });

    it("should show plateTaken next to the field (CA9, CL1)", async () => {
      mockedService.addVehicle.mockResolvedValue(apiHttpError(409, { code: "plateTaken" }));
      const { container } = await renderPage();
      await submit("AB 123 CD");
      const input = screen.getByLabelText("Patente");
      expect(await screen.findByText(plateTaken)).toBeInTheDocument();
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveFocus();
      expect(screen.getByRole("alert")).toHaveTextContent("");
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should show vehicleLimitReached in the alert of the form (CL10)", async () => {
      mockedService.addVehicle.mockResolvedValue(
        apiHttpError(409, { code: "vehicleLimitReached" })
      );
      await renderPage();
      await submit("AB 123 CD");
      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent(limitReached);
      });
      expect(screen.getByLabelText("Patente")).not.toHaveAttribute("aria-invalid", "true");
    });

    it("should show Guardando… and send a single request with two taps (escenario 10)", async () => {
      const pending = deferred<ApiResult<{ id: number; plate: string }>>();
      mockedService.addVehicle.mockReturnValue(pending.promise);
      await renderPage();
      await submit("AB 123 CD");
      const user = userEvent.setup();
      const button = screen.getByRole("button", { name: "Guardando…" });
      expect(button).toHaveAttribute("aria-disabled", "true");
      await user.click(button);
      expect(mockedService.addVehicle).toHaveBeenCalledTimes(1);
      await act(async () => {
        pending.resolve(apiOk({ id: 7, plate: "AB 123 CD" }, 201));
        await pending.promise;
      });
    });

    it("should go to Iniciá sesión with the notice on sessionClosed", async () => {
      mockedService.addVehicle.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
      await renderPage();
      await submit("AB 123 CD");
      expect(await screen.findByText('login {"notice":"sessionClosed"}')).toBeInTheDocument();
    });
  });

  describe("cancel", () => {
    it("should go to / without a request nor a confirmation (escenario 9)", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.type(screen.getByLabelText("Patente"), "AB 123 CD");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(await screen.findByText("mis vehículos null")).toBeInTheDocument();
      expect(mockedService.addVehicle).not.toHaveBeenCalled();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  describe("with 20 vehicles", () => {
    it("should go to / with vehicleLimitReached without showing the form", async () => {
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(createMockFullVehicleList())));
      renderWithProvider(
        <Routes>
          <Route element={<AccountRoute />}>
            <Route path="/" element={<ShowState name="mis vehículos" />} />
            <Route path="/vehiculos/nuevo" element={<AddVehiclePage />} />
          </Route>
        </Routes>,
        ["/vehiculos/nuevo"]
      );
      expect(
        await screen.findByText('mis vehículos {"notice":"vehicleLimitReached"}')
      ).toBeInTheDocument();
      expect(screen.queryByLabelText("Patente")).not.toBeInTheDocument();
    });
  });
});
