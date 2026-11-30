import type { ApiResult } from "@/types/api";
import type { Me, ServiceRecord, ServiceRecordData, Vehicle } from "@/types/app";

import ApiService from "@/services/apiService";

interface SavedVehicle {
  id: number;
  plate: string;
}

const VehicleService = {
  getMe: (): Promise<ApiResult<Me>> => ApiService.request<Me>("GET", "/me"),

  getVehicle: (vehicleId: number): Promise<ApiResult<Vehicle>> =>
    ApiService.request<Vehicle>("GET", `/vehicles/${vehicleId}`),

  addVehicle: (requestId: string, plate: string): Promise<ApiResult<SavedVehicle>> =>
    ApiService.request<SavedVehicle>("POST", "/vehicles", { requestId, plate }),

  updatePlate: (vehicleId: number, plate: string): Promise<ApiResult<SavedVehicle>> =>
    ApiService.request<SavedVehicle>("PATCH", `/vehicles/${vehicleId}`, { plate }),

  deleteVehicle: (vehicleId: number): Promise<ApiResult<null>> =>
    ApiService.request<null>("DELETE", `/vehicles/${vehicleId}`),

  addRecord: (
    vehicleId: number,
    requestId: string,
    data: ServiceRecordData
  ): Promise<ApiResult<ServiceRecord>> =>
    ApiService.request<ServiceRecord>("POST", `/vehicles/${vehicleId}/services`, {
      requestId,
      ...data,
    }),

  updateRecord: (
    vehicleId: number,
    id: number,
    data: ServiceRecordData
  ): Promise<ApiResult<ServiceRecord>> =>
    ApiService.request<ServiceRecord>("PUT", `/vehicles/${vehicleId}/services/${id}`, data),

  deleteRecord: (vehicleId: number, id: number): Promise<ApiResult<null>> =>
    ApiService.request<null>("DELETE", `/vehicles/${vehicleId}/services/${id}`),
};

export default VehicleService;
