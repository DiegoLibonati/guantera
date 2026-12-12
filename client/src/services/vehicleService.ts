import type { ApiResult } from "@/types/api";
import type {
  CurrentMileage,
  Me,
  RecordsView,
  ServiceRecord,
  ServiceRecordData,
  Vehicle,
  VehicleRecordsPage,
} from "@/types/app";

import ApiService from "@/services/apiService";

interface SavedVehicle {
  id: number;
  plate: string;
}

const VehicleService = {
  getMe: (page?: number): Promise<ApiResult<Me>> =>
    ApiService.request<Me>("GET", page === undefined ? "/me" : `/me?page=${page}`),

  getVehicle: (vehicleId: number): Promise<ApiResult<Vehicle>> =>
    ApiService.request<Vehicle>("GET", `/vehicles/${vehicleId}`),

  searchRecords: (vehicleId: number, view: RecordsView): Promise<ApiResult<VehicleRecordsPage>> =>
    ApiService.request<VehicleRecordsPage>("POST", `/vehicles/${vehicleId}/services/search`, view),

  getRecord: (vehicleId: number, id: number): Promise<ApiResult<ServiceRecord>> =>
    ApiService.request<ServiceRecord>("GET", `/vehicles/${vehicleId}/services/${id}`),

  addVehicle: (requestId: string, plate: string): Promise<ApiResult<SavedVehicle>> =>
    ApiService.request<SavedVehicle>("POST", "/vehicles", { requestId, plate }),

  updatePlate: (vehicleId: number, plate: string): Promise<ApiResult<SavedVehicle>> =>
    ApiService.request<SavedVehicle>("PATCH", `/vehicles/${vehicleId}`, { plate }),

  updateMileage: (
    vehicleId: number,
    km: number,
    date: string
  ): Promise<ApiResult<CurrentMileage>> =>
    ApiService.request<CurrentMileage>("PUT", `/vehicles/${vehicleId}/mileage`, { km, date }),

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
