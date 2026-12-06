import { Navigate, Route, Routes } from "react-router";

import type { JSX } from "react";

import AddVehiclePage from "@/pages/AddVehiclePage/AddVehiclePage";
import ChangeEmailPage from "@/pages/ChangeEmailPage/ChangeEmailPage";
import ChangePasswordPage from "@/pages/ChangePasswordPage/ChangePasswordPage";
import ConfirmEmailPage from "@/pages/ConfirmEmailPage/ConfirmEmailPage";
import DeleteAccountPage from "@/pages/DeleteAccountPage/DeleteAccountPage";
import EditPlatePage from "@/pages/EditPlatePage/EditPlatePage";
import EmailChangeLinkPage from "@/pages/EmailChangeLinkPage/EmailChangeLinkPage";
import EmailConfirmationLinkPage from "@/pages/EmailConfirmationLinkPage/EmailConfirmationLinkPage";
import LoginPage from "@/pages/LoginPage/LoginPage";
import MyVehiclesPage from "@/pages/MyVehiclesPage/MyVehiclesPage";
import NewPasswordPage from "@/pages/NewPasswordPage/NewPasswordPage";
import ProfilePage from "@/pages/ProfilePage/ProfilePage";
import RecoverPasswordPage from "@/pages/RecoverPasswordPage/RecoverPasswordPage";
import ServiceRecordFormPage from "@/pages/ServiceRecordFormPage/ServiceRecordFormPage";
import SignupPage from "@/pages/SignupPage/SignupPage";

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
      <Route path="/confirmar-nuevo-email/:token" element={<EmailChangeLinkPage />} />
      <Route path="/contrasena-nueva/:token" element={<NewPasswordPage />} />
      <Route element={<AccountRoute />}>
        <Route path="/" element={<MyVehiclesPage />}>
          <Route path="vehiculos/nuevo" element={<AddVehiclePage />} />
        </Route>
        <Route path="/perfil" element={<ProfilePage />}>
          <Route path="email" element={<ChangeEmailPage />} />
          <Route path="contrasena" element={<ChangePasswordPage />} />
          <Route path="eliminar-cuenta" element={<DeleteAccountPage />} />
        </Route>
        <Route path="/vehiculos/:vehicleId" element={<VehicleRoute />}>
          <Route path="services/nuevo" element={<ServiceRecordFormPage mode="new" />} />
          <Route path="services/:id/editar" element={<ServiceRecordFormPage mode="edit" />} />
          <Route path="patente/corregir" element={<EditPlatePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};
