import { Navigate, Route, Routes } from "react-router";

import type { JSX } from "react";

import AddVehiclePage from "@/pages/AddVehiclePage/AddVehiclePage";
import ConfirmEmailPage from "@/pages/ConfirmEmailPage/ConfirmEmailPage";
import DeleteAccountPage from "@/pages/DeleteAccountPage/DeleteAccountPage";
import EditPlatePage from "@/pages/EditPlatePage/EditPlatePage";
import EmailConfirmationLinkPage from "@/pages/EmailConfirmationLinkPage/EmailConfirmationLinkPage";
import LoginPage from "@/pages/LoginPage/LoginPage";
import MyVehiclesPage from "@/pages/MyVehiclesPage/MyVehiclesPage";
import NewPasswordPage from "@/pages/NewPasswordPage/NewPasswordPage";
import RecoverPasswordPage from "@/pages/RecoverPasswordPage/RecoverPasswordPage";
import ServiceRecordFormPage from "@/pages/ServiceRecordFormPage/ServiceRecordFormPage";
import SignupPage from "@/pages/SignupPage/SignupPage";
import VehiclePage from "@/pages/VehiclePage/VehiclePage";

import { AccountRoute } from "@/router/AccountRoute";
import { GuestRoute } from "@/router/GuestRoute";
import { VehicleRoute } from "@/router/VehicleRoute";

export const GuanteraRouter = (): JSX.Element => {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/iniciar-sesion" element={<LoginPage />} />
        <Route path="/crear-cuenta" element={<SignupPage />} />
        <Route path="/confirma-tu-email" element={<ConfirmEmailPage />} />
        <Route path="/recuperar-contrasena" element={<RecoverPasswordPage />} />
      </Route>
      <Route path="/confirmar-email/:token" element={<EmailConfirmationLinkPage />} />
      <Route path="/contrasena-nueva/:token" element={<NewPasswordPage />} />
      <Route element={<AccountRoute />}>
        <Route path="/" element={<MyVehiclesPage />} />
        <Route path="/vehiculos/nuevo" element={<AddVehiclePage />} />
        <Route path="/eliminar-cuenta" element={<DeleteAccountPage />} />
        <Route path="/vehiculos/:vehicleId" element={<VehicleRoute />}>
          <Route index element={<VehiclePage />} />
          <Route path="services/nuevo" element={<ServiceRecordFormPage mode="new" />} />
          <Route path="services/:id/editar" element={<ServiceRecordFormPage mode="edit" />} />
          <Route path="patente/corregir" element={<EditPlatePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};
