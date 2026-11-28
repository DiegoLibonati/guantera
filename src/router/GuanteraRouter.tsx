import { Navigate, Route, Routes } from "react-router";

import type { JSX } from "react";

import EditPlatePage from "@/pages/EditPlatePage/EditPlatePage";
import ServiceRecordFormPage from "@/pages/ServiceRecordFormPage/ServiceRecordFormPage";

import { RootRoute } from "@/router/RootRoute";
import { VehicleRoute } from "@/router/VehicleRoute";

export const GuanteraRouter = (): JSX.Element => {
  return (
    <Routes>
      <Route path="/" element={<RootRoute />} />
      <Route element={<VehicleRoute />}>
        <Route path="/services/nuevo" element={<ServiceRecordFormPage mode="new" />} />
        <Route path="/services/:id/editar" element={<ServiceRecordFormPage mode="edit" />} />
        <Route path="/patente/corregir" element={<EditPlatePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
