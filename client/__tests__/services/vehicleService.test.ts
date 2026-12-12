import ApiService from "@/services/apiService";
import VehicleService from "@/services/vehicleService";

import {
  apiOk,
  createMockMe,
  createMockRecordsPage,
  createMockVehicle,
} from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/apiService");

const mockRequest = jest.mocked(ApiService.request);

const data = { date: "2026-11-20", km: 50000, workDone: "Cambio de pastillas", costCents: 1200000 };
const requestId = "0f8e2c3a-1b2c-4d5e-8f90-123456789abc";

describe("VehicleService", () => {
  beforeEach(() => {
    mockRequest.mockResolvedValue(apiOk(createMockMe()));
  });

  it("getMe should call GET /me and return the result unchanged", async () => {
    const result = apiOk(createMockMe());
    mockRequest.mockResolvedValue(result);

    expect(await VehicleService.getMe()).toBe(result);
    expect(mockRequest).toHaveBeenCalledWith("GET", "/me");
  });

  it("getMe should call GET /me?page=N with a page (FR-001)", async () => {
    const result = apiOk(createMockMe());
    mockRequest.mockResolvedValue(result);

    expect(await VehicleService.getMe(2)).toBe(result);
    expect(mockRequest).toHaveBeenCalledWith("GET", "/me?page=2");
  });

  it("getVehicle should call GET /vehicles/:id and return the result unchanged", async () => {
    const result = apiOk(createMockVehicle());
    mockRequest.mockResolvedValue(result);

    expect(await VehicleService.getVehicle(42)).toBe(result);
    expect(mockRequest).toHaveBeenCalledWith("GET", "/vehicles/42");
  });

  it("searchRecords should call POST /vehicles/:id/services/search with the view as the body (FR-015)", async () => {
    const result = apiOk(createMockRecordsPage());
    mockRequest.mockResolvedValue(result);

    expect(await VehicleService.searchRecords(42, { page: 2, query: "aceite", year: 2019 })).toBe(
      result
    );
    expect(mockRequest).toHaveBeenCalledWith("POST", "/vehicles/42/services/search", {
      page: 2,
      query: "aceite",
      year: 2019,
    });
  });

  it("searchRecords should never put the search in the path", async () => {
    await VehicleService.searchRecords(42, { page: 1, query: "zzprivado", year: null });
    expect(mockRequest.mock.calls[0]?.[1]).toBe("/vehicles/42/services/search");
  });

  it("getRecord should call GET /vehicles/:id/services/:serviceId and return the result unchanged", async () => {
    const result = apiOk(createMockVehicle().records[0]);
    mockRequest.mockResolvedValue(result);

    expect(await VehicleService.getRecord(42, 7)).toBe(result);
    expect(mockRequest).toHaveBeenCalledWith("GET", "/vehicles/42/services/7");
  });

  it("addVehicle should call POST /vehicles with the requestId and the plate", async () => {
    await VehicleService.addVehicle(requestId, "AB 123 CD");
    expect(mockRequest).toHaveBeenCalledWith("POST", "/vehicles", {
      requestId,
      plate: "AB 123 CD",
    });
  });

  it("updatePlate should call PATCH /vehicles/:id", async () => {
    await VehicleService.updatePlate(42, "AC 456 DE");
    expect(mockRequest).toHaveBeenCalledWith("PATCH", "/vehicles/42", { plate: "AC 456 DE" });
  });

  it("updateMileage should call PUT /vehicles/:id/mileage and return the result unchanged", async () => {
    const result = apiOk({ km: 52300, date: "2026-12-08" });
    mockRequest.mockResolvedValue(result);

    expect(await VehicleService.updateMileage(42, 52300, "2026-12-08")).toBe(result);
    expect(mockRequest).toHaveBeenCalledWith("PUT", "/vehicles/42/mileage", {
      km: 52300,
      date: "2026-12-08",
    });
  });

  it("deleteVehicle should call DELETE /vehicles/:id", async () => {
    await VehicleService.deleteVehicle(42);
    expect(mockRequest).toHaveBeenCalledWith("DELETE", "/vehicles/42");
  });

  it("addRecord should call POST /vehicles/:id/services with the requestId", async () => {
    await VehicleService.addRecord(42, requestId, data);
    expect(mockRequest).toHaveBeenCalledWith("POST", "/vehicles/42/services", {
      requestId,
      ...data,
    });
  });

  it("updateRecord should call PUT /vehicles/:id/services/:serviceId", async () => {
    await VehicleService.updateRecord(42, 7, data);
    expect(mockRequest).toHaveBeenCalledWith("PUT", "/vehicles/42/services/7", data);
  });

  it("deleteRecord should call DELETE /vehicles/:id/services/:serviceId", async () => {
    await VehicleService.deleteRecord(42, 7);
    expect(mockRequest).toHaveBeenCalledWith("DELETE", "/vehicles/42/services/7");
  });
});
