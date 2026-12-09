import { toCurrentAddress } from "@/helpers/toCurrentAddress";

const at = (pathname: string, search = ""): ReturnType<typeof toCurrentAddress> =>
  toCurrentAddress({ pathname, search });

const LEGACY_ROWS: [string, string][] = [
  ["/", "/vehicles"],
  ["/vehiculos/nuevo", "/vehicles/new"],
  ["/vehiculos/42", "/vehicles/42"],
  ["/vehiculos/42/patente/corregir", "/vehicles/42/edit"],
  ["/vehiculos/42/services/nuevo", "/vehicles/42/services/new"],
  ["/vehiculos/42/services/7/editar", "/vehicles/42/services/7/edit"],
  ["/perfil", "/profile"],
  ["/perfil/email", "/profile/email"],
  ["/perfil/contrasena", "/profile/password"],
  ["/perfil/eliminar-cuenta", "/profile/delete-account"],
  ["/iniciar-sesion", "/login"],
  ["/crear-cuenta", "/signup"],
  ["/confirma-tu-email", "/verify-email"],
  ["/recuperar-contrasena", "/forgot-password"],
  ["/confirmar-email/9MM9_hU-g1JC", "/verify-email/confirm/9MM9_hU-g1JC"],
  ["/contrasena-nueva/9MM9_hU-g1JC", "/reset-password/9MM9_hU-g1JC"],
  ["/confirmar-nuevo-email/9MM9_hU-g1JC", "/verify-email-change/9MM9_hU-g1JC"],
];

describe("toCurrentAddress", () => {
  describe("the 17 rows of RN4", () => {
    it.each(LEGACY_ROWS)("should take %s to %s", (from, to) => {
      expect(at(from)).toEqual({ pathname: to, search: "" });
    });
  });

  it("should take /vehiculos/nuevo to /vehicles/new, not to /vehicles/nuevo", () => {
    expect(at("/vehiculos/nuevo")).toEqual({ pathname: "/vehicles/new", search: "" });
  });

  describe("trailing slash (R8)", () => {
    it("should take /iniciar-sesion/ to /login", () => {
      expect(at("/iniciar-sesion/")).toEqual({ pathname: "/login", search: "" });
    });

    it.each([
      ["/login/", "/login"],
      ["/vehicles/new/", "/vehicles/new"],
      ["/vehicles/42/", "/vehicles/42"],
    ])("should take the new address %s to %s", (from, to) => {
      expect(at(from)).toEqual({ pathname: to, search: "" });
    });
  });

  it("should not tell upper case from lower case, like the routes", () => {
    expect(at("/Perfil")).toEqual({ pathname: "/profile", search: "" });
  });

  it("should keep the parameters when the address changes", () => {
    expect(at("/perfil", "?x=1")).toEqual({ pathname: "/profile", search: "?x=1" });
  });

  describe("returns null", () => {
    it.each([
      "/vehicles",
      "/vehicles/42",
      "/vehicles/42/services/7/edit",
      "/profile/password",
      "/login",
      "/reset-password/9MM9_hU-g1JC",
    ])("should return null for the new address %s", (pathname) => {
      expect(at(pathname)).toBeNull();
    });

    it("should return null for /eliminar-cuenta of v4, which is not in the table (CL7)", () => {
      expect(at("/eliminar-cuenta")).toBeNull();
    });

    it("should return null for /vehiculos/42/cualquier-cosa", () => {
      expect(at("/vehiculos/42/cualquier-cosa")).toBeNull();
    });
  });

  it.each(LEGACY_ROWS)("should be idempotent: what %s returns gives null", (from) => {
    const current = at(from);
    expect(current).not.toBeNull();
    expect(toCurrentAddress(current!)).toBeNull();
  });

  describe("page and year (step 3)", () => {
    it("should take /vehiculos/42?pagina=3&anio=2019 to /vehicles/42?page=3&year=2019", () => {
      expect(at("/vehiculos/42", "?pagina=3&anio=2019")).toEqual({
        pathname: "/vehicles/42",
        search: "?page=3&year=2019",
      });
    });

    it("should rename pagina in a new address (CL8)", () => {
      expect(at("/vehicles", "?pagina=2")).toEqual({ pathname: "/vehicles", search: "?page=2" });
    });

    it("should take /?pagina=2 to /vehicles?page=2", () => {
      expect(at("/", "?pagina=2")).toEqual({ pathname: "/vehicles", search: "?page=2" });
    });

    it("should keep the order of the parameters", () => {
      expect(at("/vehicles/42", "?anio=2019&pagina=3")).toEqual({
        pathname: "/vehicles/42",
        search: "?year=2019&page=3",
      });
    });

    it("should keep the new name and drop the old one when both are there", () => {
      expect(at("/vehicles", "?page=2&pagina=5")).toEqual({
        pathname: "/vehicles",
        search: "?page=2",
      });
    });

    it("should keep the other parameters", () => {
      expect(at("/vehicles", "?x=1&pagina=2")).toEqual({
        pathname: "/vehicles",
        search: "?x=1&page=2",
      });
    });

    it("should return null for /vehicles/42?page=2&year=2024", () => {
      expect(at("/vehicles/42", "?page=2&year=2024")).toBeNull();
    });

    it.each([
      ["/vehiculos/42", "?pagina=3&anio=2019"],
      ["/", "?pagina=2"],
      ["/vehicles", "?page=2&pagina=5"],
      ["/vehicles/42/", "?x=1&anio=2019"],
    ])("should be idempotent with the parameters of %s%s", (pathname, search) => {
      const current = at(pathname, search);
      expect(current).not.toBeNull();
      expect(toCurrentAddress(current!)).toBeNull();
    });
  });
});
