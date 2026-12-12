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
import UpdateMileagePage from "@/pages/UpdateMileagePage/UpdateMileagePage";

import { AccountRoute } from "@/router/AccountRoute";
import { GuestRoute } from "@/router/GuestRoute";
import { LegacyRoute } from "@/router/LegacyRoute";
import { VehicleRoute } from "@/router/VehicleRoute";

export const GuanteraRouter = (): JSX.Element => {
  return (
    <Routes>
      <Route element={<LegacyRoute />}>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/verify-email" element={<ConfirmEmailPage />} />
          <Route path="/forgot-password" element={<RecoverPasswordPage />} />
        </Route>
        <Route path="/verify-email/confirm/:token" element={<EmailConfirmationLinkPage />} />
        <Route path="/verify-email-change/:token" element={<EmailChangeLinkPage />} />
        <Route path="/reset-password/:token" element={<NewPasswordPage />} />
        <Route element={<AccountRoute />}>
          <Route path="/vehicles" element={<MyVehiclesPage />}>
            <Route path="new" element={<AddVehiclePage />} />
          </Route>
          <Route path="/profile" element={<ProfilePage />}>
            <Route path="email" element={<ChangeEmailPage />} />
            <Route path="password" element={<ChangePasswordPage />} />
            <Route path="delete-account" element={<DeleteAccountPage />} />
          </Route>
          <Route path="/vehicles/:vehicleId" element={<VehicleRoute />}>
            <Route path="services/new" element={<ServiceRecordFormPage mode="new" />} />
            <Route path="services/:id/edit" element={<ServiceRecordFormPage mode="edit" />} />
            <Route path="edit" element={<EditPlatePage />} />
            <Route path="mileage" element={<UpdateMileagePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/vehicles" replace />} />
        </Route>
      </Route>
    </Routes>
  );
};
