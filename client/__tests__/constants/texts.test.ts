import { texts } from "@/constants/texts";

describe("texts", () => {
  describe("messages", () => {
    it.each([
      [
        "plateInvalid",
        "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC.",
      ],
      ["dateRequired", "Ingresá la fecha del service."],
      ["dateInvalid", "La fecha no es válida. Usá el formato DD/MM/AAAA."],
      ["dateFuture", "La fecha no puede ser posterior a hoy."],
      ["kmRequired", "Ingresá el kilometraje."],
      ["kmInvalid", "El kilometraje tiene que ser un número entero, sin decimales."],
      ["kmTooHigh", "El kilometraje no puede superar los 2.000.000 km."],
      ["workDoneRequired", "Ingresá qué se hizo."],
      ["workDoneMaxChars", "Máximo 500 caracteres."],
      ["workDoneMaxLines", "Máximo 20 renglones."],
      [
        "workDoneUnsupportedCharacters",
        "Sacá los emojis o símbolos especiales: no se pueden poner en la libreta.",
      ],
      ["costInvalid", "El costo tiene que ser un monto en pesos, con hasta 2 decimales."],
      ["costTooHigh", "El costo no puede superar $ 999.999.999,99."],
      ["emptyList", "Todavía no cargaste ningún service."],
      ["building", "Armando la libreta…"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });
  });

  describe("v2 messages", () => {
    it.each([
      ["emailRequired", "Ingresá tu email."],
      ["emailInvalid", "El email no es válido."],
      ["emailTaken", "Ya existe una cuenta con ese email."],
      ["passwordRequired", "Ingresá tu contraseña."],
      ["passwordTooShort", "La contraseña tiene que tener al menos 8 caracteres."],
      ["passwordTooLong", "La contraseña puede tener hasta 64 caracteres."],
      ["invalidCredentials", "Email o contraseña incorrectos."],
      ["tooManyAttempts", "Demasiados intentos. Probá de nuevo en 15 minutos."],
      [
        "resetRequested",
        "Si existe una cuenta con ese email, te enviamos un enlace para crear una contraseña nueva.",
      ],
      ["linkExpired", "El enlace venció. Pedí uno nuevo."],
      ["passwordReset", "Listo. Ya podés entrar con tu contraseña nueva."],
      ["sessionClosed", "Tu sesión se cerró. Iniciá sesión de nuevo."],
      ["wrongPassword", "La contraseña es incorrecta."],
      ["accountDeleted", "Tu cuenta fue eliminada."],
      ["serviceDeletedElsewhere", "Este service fue eliminado desde otro dispositivo."],
      ["vehicleDeletedElsewhere", "Este vehículo fue eliminado desde otro dispositivo."],
      ["saveError", "No se pudo guardar. Revisá tu conexión e intentá de nuevo."],
      ["loadError", "No se pudo cargar. Revisá tu conexión e intentá de nuevo."],
      ["downloadError", "No se pudo descargar la libreta. Revisá tu conexión e intentá de nuevo."],
      ["notFound", "No encontramos lo que buscás."],
      ["emailRateLimited", "Esperá unos minutos para pedir otro enlace."],
      [
        "privacyNotice",
        "Usamos tu email solo para tu cuenta y para mandarte los enlaces de Guantera. Podés eliminar tu cuenta cuando quieras.",
      ],
      [
        "deleteAccountQuestion",
        "¿Eliminar tu cuenta? Se borran tu email, tus vehículos y todos sus services. No se puede deshacer. Si querés una copia, descargá la libreta de cada vehículo antes.",
      ],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });
  });

  describe("v3 messages", () => {
    it.each([
      ["myVehiclesTitle", "Mis vehículos"],
      ["addVehicle", "Agregar vehículo"],
      ["noVehicles", "Todavía no agregaste ningún vehículo."],
      ["vehicleLimitReached", "Llegaste al máximo de 20 vehículos."],
      ["plateTaken", "Ya tenés un vehículo con esa patente."],
      ["backToMyVehicles", "Volver a Mis vehículos"],
      ["vehicleOneRecord", "1 service"],
      ["vehicleNoRecords", "Sin services"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });

    it("should build vehicleRecordCount with the number already formatted", () => {
      expect(texts.vehicleRecordCount("1.000")).toBe("1.000 services");
    });

    it("should build vehicleItem with a middle dot between two spaces", () => {
      expect(texts.vehicleItem("AB 123 CD", "5 services")).toBe("AB 123 CD · 5 services");
      expect(texts.vehicleItem("AB 123 CD", "5 services")).toBe("AB 123 CD · 5 services");
    });
  });

  describe("waits", () => {
    it.each([
      ["saving", "Guardando…"],
      ["signingIn", "Entrando…"],
      ["creatingAccount", "Creando la cuenta…"],
      ["sending", "Enviando…"],
      ["deleting", "Eliminando…"],
      ["loading", "Cargando…"],
    ] as const)(
      "should have the exact text for %s ending in the ellipsis character",
      (key, expected) => {
        expect(texts[key]).toBe(expected);
        expect(texts[key].endsWith("…")).toBe(true);
      }
    );
  });

  describe("v2 titles, fields, buttons and links", () => {
    it.each([
      ["loginTitle", "Iniciá sesión"],
      ["signupTitle", "Creá tu cuenta"],
      ["confirmTitle", "Confirmá tu email"],
      ["recoverTitle", "Recuperá tu contraseña"],
      ["newPasswordTitle", "Creá una contraseña nueva"],
      ["deleteAccountTitle", "Eliminar cuenta"],
      ["deleteAccount", "Eliminar cuenta"],
      ["emailLabel", "Email"],
      ["passwordLabel", "Contraseña"],
      ["newPasswordLabel", "Contraseña nueva"],
      ["passwordHint", "Entre 8 y 64 caracteres."],
      ["login", "Entrar"],
      ["createAccount", "Crear cuenta"],
      ["sendLink", "Enviar enlace"],
      ["resendLink", "Reenviar el enlace"],
      ["requestAnotherLink", "Pedir otro enlace"],
      ["signIn", "Iniciar sesión"],
      ["retry", "Reintentar"],
      ["logout", "Cerrar sesión"],
      ["show", "Mostrar"],
      ["hide", "Ocultar"],
      ["createAccountLink", "Crear una cuenta"],
      ["forgotPasswordLink", "Me olvidé la contraseña"],
      ["haveAccountLink", "Ya tengo cuenta"],
      ["backToLogin", "Volver a iniciar sesión"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });
  });

  describe("removed v1 texts", () => {
    it("should not have storageNotice nor storageError", () => {
      expect("storageNotice" in texts).toBe(false);
      expect("storageError" in texts).toBe(false);
    });
  });

  describe("titles, fields and buttons", () => {
    it.each([
      ["appName", "Guantera"],
      ["logbookSubtitle", "Libreta de services"],
      ["plateLabel", "Patente"],
      ["save", "Guardar"],
      ["cancel", "Cancelar"],
      ["edit", "Editar"],
      ["delete", "Eliminar"],
      ["addRecord", "Cargar service"],
      ["downloadLogbook", "Descargar libreta"],
      ["editPlate", "Corregir patente"],
      ["deleteVehicle", "Eliminar vehículo"],
      ["formTitleNew", "Cargar service"],
      ["formTitleEdit", "Editar service"],
      ["dateLabel", "Fecha"],
      ["dateHint", "DD/MM/AAAA"],
      ["kmLabel", "Kilometraje"],
      ["workDoneLabel", "Qué se hizo"],
      ["costLabel", "Costo (opcional)"],
      ["fieldDate", "Fecha"],
      ["fieldKm", "Kilometraje"],
      ["fieldWorkDone", "Qué se hizo"],
      ["fieldCost", "Costo"],
      ["noCost", "—"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });
  });

  describe("special characters", () => {
    it("should end building with the ellipsis character", () => {
      expect(texts.building.endsWith("…")).toBe(true);
    });

    it("should use the em dash for noCost", () => {
      expect(texts.noCost).toBe("—");
    });

    it("should use the masculine ordinal indicator in recordHeading", () => {
      expect(texts.recordHeading(1)).toContain("º");
    });
  });

  describe("functions", () => {
    it("should build recordHeading", () => {
      expect(texts.recordHeading(1)).toBe("Service N.º 1");
    });

    it("should build recordCount in singular and plural", () => {
      expect(texts.recordCount(1)).toBe("1 service registrado");
      expect(texts.recordCount(3)).toBe("3 services registrados");
    });

    it("should build downloadedOn", () => {
      expect(texts.downloadedOn("28/11/2026")).toBe("Descargada el 28/11/2026");
    });

    it("should build pageFooter", () => {
      expect(texts.pageFooter(1, 4)).toBe("Página 1 de 4");
    });

    it("should build deleteRecordQuestion", () => {
      expect(texts.deleteRecordQuestion("15/03/2026", "45.000 km")).toBe(
        "¿Eliminar el service del 15/03/2026 a 45.000 km? No se puede deshacer."
      );
    });

    it("should build confirmSent, confirmPending and confirmResent with the email", () => {
      expect(texts.confirmSent("ana@mail.com")).toBe(
        "Te enviamos un enlace a ana@mail.com. Tocalo para entrar a Guantera. Si no lo ves, revisá el correo no deseado."
      );
      expect(texts.confirmPending("ana@mail.com")).toBe(
        "Todavía no confirmaste tu email. Revisá el enlace que te mandamos a ana@mail.com o pedí uno nuevo."
      );
      expect(texts.confirmResent("ana@mail.com")).toBe(
        "Te enviamos un enlace nuevo a ana@mail.com."
      );
    });

    it("should build signedInAs", () => {
      expect(texts.signedInAs("ana@mail.com")).toBe("Entraste como ana@mail.com");
    });

    it("should build deleteVehicleQuestion", () => {
      expect(texts.deleteVehicleQuestion("AB 123 CD")).toBe(
        "¿Eliminar el vehículo AB 123 CD y todos sus services? No se puede deshacer. Si querés una copia, descargá la libreta antes."
      );
    });
  });
});
