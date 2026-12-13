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
      ["building", "Preparando libreta…"],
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
      ["passwordReset", "Listo. Ya podés entrar con tu contraseña nueva."],
      ["sessionClosed", "Tu sesión se cerró. Iniciá sesión de nuevo."],
      ["wrongPassword", "La contraseña es incorrecta."],
      ["accountDeleted", "Tu cuenta fue eliminada."],
      ["serviceDeletedElsewhere", "Este service fue eliminado desde otro dispositivo."],
      ["vehicleDeletedElsewhere", "Este vehículo fue eliminado desde otro dispositivo."],
      ["saveError", "No se pudo guardar. Revisá tu conexión e intentá de nuevo."],
      ["downloadError", "No se pudo descargar la libreta. Revisá tu conexión e intentá de nuevo."],
      ["notFound", "No encontramos lo que buscás."],
      ["emailRateLimited", "Esperá unos minutos para pedir otro enlace."],
      [
        "privacyNotice",
        "Usamos tu email solo para tu cuenta y para mandarte los enlaces de Guantera. Podés eliminar tu cuenta cuando quieras.",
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
      ["backToMyVehicles", "Mis vehículos"],
      ["vehicleOneRecord", "1 service"],
      ["vehicleNoRecords", "Sin services"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });

    it("should build vehicleRecordCount with the number already formatted", () => {
      expect(texts.vehicleRecordCount("1.000")).toBe("1.000 services");
    });
  });

  describe("v4 texts", () => {
    it.each([
      ["tagline", "Tu libreta de services, siempre a mano."],
      ["plateHint", "Ej.: AB 123 CD"],
      ["workDoneHint", "Hasta 500 caracteres."],
      ["kmSuffix", "km"],
      ["costPrefix", "$"],
      ["searchLabel", "Buscar en los services"],
      ["yearLabel", "Año"],
      ["allYears", "Todos los años"],
      ["clearFilters", "Limpiar filtros"],
      ["filterCountOne", "Mostrando 1 de 1 service"],
      ["noVehiclesText", "Agregá la patente para empezar tu libreta."],
      ["emptyListText", "Cargá el primero con el ticket del taller."],
      ["noResults", "No hay services que coincidan."],
      ["noResultsText", "Probá con otra palabra o con otro año."],
      ["notFoundText", "Puede que se haya eliminado."],
      ["goToMyVehicles", "Ir a Mis vehículos"],
      ["loadErrorTitle", "No se pudo cargar."],
      ["loadErrorText", "Revisá tu conexión."],
      ["vehicleAdded", "Vehículo agregado."],
      ["plateUpdated", "Patente corregida."],
      ["vehicleDeleted", "Vehículo eliminado."],
      ["recordSaved", "Service guardado."],
      ["recordUpdated", "Service actualizado."],
      ["recordDeleted", "Service eliminado."],
      ["deleteRecordTitle", "¿Eliminar este service?"],
      ["cannotUndo", "No se puede deshacer."],
      [
        "deleteVehicleOneRecord",
        "También se borra su service. No se puede deshacer. Si querés una copia, descargá la libreta antes.",
      ],
      ["deleteAccountText", "Se borran tu email, tus vehículos y todos sus services."],
      [
        "deleteAccountCopyAdvice",
        "Si querés una copia, descargá la libreta de cada vehículo antes.",
      ],
      ["linkExpiredTitle", "Este enlace ya no sirve"],
      ["resetLinkExpired", "Venció o ya se usó. Pedí uno nuevo para crear tu contraseña."],
      ["confirmLinkExpired", "Venció o ya se usó. Iniciá sesión para pedir uno nuevo."],
      ["requestNewLink", "Pedir un enlace nuevo"],
      ["savePassword", "Guardar contraseña"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });

    it("should build filterCount with the numbers already formatted", () => {
      expect(texts.filterCount("2", "12")).toBe("Mostrando 2 de 12 services");
    });

    it("should build lastRecord with a middle dot between two spaces", () => {
      expect(texts.lastRecord("15/03/2026", "45.000 km")).toBe("Último: 15/03/2026 · 45.000 km");
    });

    it("should build deleteRecordText", () => {
      expect(texts.deleteRecordText("15/03/2026", "45.000 km")).toBe(
        "15/03/2026 · 45.000 km. No se puede deshacer."
      );
    });

    it("should build deleteVehicleTitle with the plate", () => {
      expect(texts.deleteVehicleTitle("AB 123 CD")).toBe("¿Eliminar AB 123 CD?");
    });

    it("should build deleteVehicleRecords with the number already formatted", () => {
      expect(texts.deleteVehicleRecords("1.000")).toBe(
        "También se borran sus 1.000 services. No se puede deshacer. Si querés una copia, descargá la libreta antes."
      );
    });
  });

  describe("v5 texts", () => {
    it.each([
      ["previousPage", "Anterior"],
      ["nextPage", "Siguiente"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });

    it("should build pageStatus with the numbers already formatted", () => {
      expect(texts.pageStatus("1", "1.000")).toBe("Página 1 de 1.000");
    });
  });

  describe("v6 texts", () => {
    it.each([
      ["accountMenu", "Menú de la cuenta"],
      ["myProfile", "Mi perfil"],
      ["profileTitle", "Mi perfil"],
      ["emailCardTitle", "Email"],
      ["passwordCardTitle", "Contraseña"],
      ["changeEmail", "Cambiar email"],
      ["changePassword", "Cambiar contraseña"],
      ["newEmailLabel", "Email nuevo"],
      ["currentPasswordLabel", "Contraseña actual"],
      ["emailUnchanged", "Ese ya es tu email."],
      ["passwordUnchanged", "La contraseña nueva tiene que ser distinta de la actual."],
      ["passwordChanged", "Contraseña actualizada."],
      ["emailChangedTitle", "Email actualizado"],
      ["emailChangeLinkExpired", "Venció o ya se usó. Pedí el cambio de nuevo desde Mi perfil."],
      ["emailChangeFailedTitle", "No se pudo cambiar el email"],
      ["emailChangeFailedText", "Ese email ya lo usa otra cuenta."],
      ["continue", "Continuar"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });

    it("should build emailChangePending with the requested email", () => {
      expect(texts.emailChangePending("ana.perez@mail.com")).toBe(
        "Te enviamos un enlace a ana.perez@mail.com para confirmar el cambio."
      );
    });

    it("should build emailChangedText with the new email", () => {
      expect(texts.emailChangedText("ana.perez@mail.com")).toBe(
        "Desde ahora entrás con ana.perez@mail.com."
      );
    });
  });

  describe("v7 texts", () => {
    it.each([
      ["showPassword", "Mostrar contraseña"],
      ["hidePassword", "Ocultar contraseña"],
      ["close", "Cerrar"],
      ["previousPageLabel", "Página anterior"],
      ["nextPageLabel", "Página siguiente"],
      ["previousPage", "Anterior"],
      ["nextPage", "Siguiente"],
      ["accountMenu", "Menú de la cuenta"],
      ["backToMyVehicles", "Mis vehículos"],
      ["delete", "Eliminar"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });

    it("should build editRecordLabel with the date and the km of the service", () => {
      expect(texts.editRecordLabel("15/03/2026", "45.000 km")).toBe(
        "Editar service del 15/03/2026 a 45.000 km"
      );
    });

    it("should build deleteRecordLabel with the date and the km of the service", () => {
      expect(texts.deleteRecordLabel("15/03/2026", "45.000 km")).toBe(
        "Eliminar service del 15/03/2026 a 45.000 km"
      );
    });
  });

  describe("v9 texts", () => {
    it.each([
      ["currentMileageLabel", "Kilometraje actual"],
      ["mileageNotSet", "Sin cargar"],
      ["updateMileage", "Actualizar kilometraje"],
      ["mileageHint", "Lo que marca hoy el tablero."],
      ["mileageUpdated", "Kilometraje actualizado."],
      ["mileageSpokenPrefix", "Kilometraje actual:"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });

    it("should build mileageUpdatedOn with the date", () => {
      expect(texts.mileageUpdatedOn("08/12/2026")).toBe("Actualizado el 08/12/2026");
    });

    it("should build coverMileage with the km and the date", () => {
      expect(texts.coverMileage("52.300 km", "08/12/2026")).toBe(
        "Kilometraje actual: 52.300 km, al 08/12/2026"
      );
    });
  });

  describe("v10 texts", () => {
    it.each([
      ["moreActions", "Más acciones"],
      ["updateMileageShort", "Kilometraje"],
      ["downloadLogbookShort", "Libreta"],
      ["buildingShort", "Preparando…"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });

    it("should end buildingShort with the ellipsis character, like building", () => {
      expect(texts.buildingShort.endsWith("…")).toBe(true);
      expect(texts.building.endsWith("…")).toBe(true);
    });

    it("should build moreActionsFor with the plate", () => {
      expect(texts.moreActionsFor("AB 123 CD")).toBe("Más acciones para AB 123 CD");
    });
  });

  describe("waits", () => {
    it.each([
      ["saving", "Guardando…"],
      ["signingIn", "Entrando…"],
      ["creatingAccount", "Creando cuenta…"],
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
      ["deleteAccountTitle", "Eliminar tu cuenta"],
      ["deleteAccount", "Eliminar cuenta"],
      ["emailLabel", "Email"],
      ["passwordLabel", "Contraseña"],
      ["newPasswordLabel", "Contraseña nueva"],
      ["passwordHint", "Entre 8 y 64 caracteres."],
      ["login", "Entrar"],
      ["createAccount", "Crear cuenta"],
      ["sendLink", "Enviar enlace"],
      ["resendLink", "Reenviar el enlace"],
      ["signIn", "Iniciar sesión"],
      ["retry", "Reintentar"],
      ["logout", "Cerrar sesión"],
      ["createAccountLink", "Crear una cuenta"],
      ["forgotPasswordLink", "Me olvidé la contraseña"],
      ["haveAccountLink", "Ya tengo cuenta"],
      ["backToLogin", "Volver a iniciar sesión"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });
  });

  describe("removed texts", () => {
    it("should not have storageNotice nor storageError", () => {
      expect("storageNotice" in texts).toBe(false);
      expect("storageError" in texts).toBe(false);
    });

    it.each([
      "signedInAs",
      "vehicleItem",
      "deleteRecordQuestion",
      "deleteVehicleQuestion",
      "deleteAccountQuestion",
      "linkExpired",
      "loadError",
      "requestAnotherLink",
    ])("should not have %s, replaced in v4", (key) => {
      expect(key in texts).toBe(false);
    });
  });

  describe("titles, fields and buttons", () => {
    it.each([
      ["appName", "Guantera"],
      ["logbookSubtitle", "Libreta de services"],
      ["plateLabel", "Patente"],
      ["save", "Guardar"],
      ["cancel", "Cancelar"],
      ["delete", "Eliminar"],
      ["addRecord", "Agregar service"],
      ["downloadLogbook", "Descargar libreta"],
      ["editPlate", "Corregir patente"],
      ["deleteVehicle", "Eliminar vehículo"],
      ["formTitleNew", "Agregar service"],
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
  });

  describe("without characters used as icons (RN2, research R15)", () => {
    const SAMPLE_ARGUMENTS: readonly (readonly (string | number)[])[] = [
      ["15/03/2026", "45.000 km"],
      ["ana@mail.com", "ana@mail.com"],
      ["AB 123 CD", "AB 123 CD"],
      ["2", "4"],
      [1, 4],
      [2, 4],
    ];

    const allTexts = (): [string, string][] =>
      Object.entries(texts).flatMap(([key, value]): [string, string][] => {
        if (typeof value === "string") return [[key, value]];
        const build = value as (...args: (string | number)[]) => string;
        return SAMPLE_ARGUMENTS.map((args): [string, string] => [key, build(...args)]);
      });

    it("should build every function with the sample values", () => {
      const functions = Object.values(texts).filter((value) => typeof value === "function");
      expect(functions.length).toBeGreaterThan(0);
      expect(allTexts().length).toBe(
        Object.keys(texts).length + functions.length * (SAMPLE_ARGUMENTS.length - 1)
      );
    });

    it.each(["←", "›", "▾"])("should not have %s in any text", (character) => {
      const found = allTexts().filter(([, text]) => text.includes(character));
      expect(found).toEqual([]);
    });

    it("should not have emojis in any text", () => {
      const found = allTexts().filter(([, text]) => /\p{Extended_Pictographic}/u.test(text));
      expect(found).toEqual([]);
    });

    it("should not start any text with +", () => {
      const found = allTexts().filter(([, text]) => text.startsWith("+"));
      expect(found).toEqual([]);
    });
  });
});
