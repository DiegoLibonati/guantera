import type { LegacyAddress } from "@/types/app";

import { PAGE_PARAM, YEAR_PARAM } from "@/constants/vars";

export const LEGACY_PARAMS: LegacyAddress[] = [
  { from: "pagina", to: PAGE_PARAM },
  { from: "anio", to: YEAR_PARAM },
];

export const LEGACY_ADDRESSES: LegacyAddress[] = [
  { from: "/", to: "/vehicles" },
  { from: "/vehiculos/nuevo", to: "/vehicles/new" },
  { from: "/vehiculos/:vehicleId", to: "/vehicles/:vehicleId" },
  { from: "/vehiculos/:vehicleId/patente/corregir", to: "/vehicles/:vehicleId/edit" },
  { from: "/vehiculos/:vehicleId/services/nuevo", to: "/vehicles/:vehicleId/services/new" },
  {
    from: "/vehiculos/:vehicleId/services/:id/editar",
    to: "/vehicles/:vehicleId/services/:id/edit",
  },
  { from: "/perfil", to: "/profile" },
  { from: "/perfil/email", to: "/profile/email" },
  { from: "/perfil/contrasena", to: "/profile/password" },
  { from: "/perfil/eliminar-cuenta", to: "/profile/delete-account" },
  { from: "/iniciar-sesion", to: "/login" },
  { from: "/crear-cuenta", to: "/signup" },
  { from: "/confirma-tu-email", to: "/verify-email" },
  { from: "/recuperar-contrasena", to: "/forgot-password" },
  { from: "/confirmar-email/:token", to: "/verify-email/confirm/:token" },
  { from: "/contrasena-nueva/:token", to: "/reset-password/:token" },
  { from: "/confirmar-nuevo-email/:token", to: "/verify-email-change/:token" },
];
