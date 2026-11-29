import { sessionCookieHelper } from "@/helpers/session_cookie.helper";

describe("sessionCookieHelper", () => {
  it("cookieName usa el prefijo __Host- solo con secure", () => {
    expect(sessionCookieHelper.cookieName(true)).toBe("__Host-guantera");
    expect(sessionCookieHelper.cookieName(false)).toBe("guantera");
  });

  it.each([true, false])("cookieOptions con secure %s", (secure) => {
    expect(sessionCookieHelper.cookieOptions(secure)).toEqual({
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: 34_560_000,
    });
  });

  it("readToken lee la cookie de la sesión y da null si no está o está vacía", () => {
    expect(sessionCookieHelper.readToken({ guantera: "abc" }, false)).toBe("abc");
    expect(sessionCookieHelper.readToken({ "__Host-guantera": "abc" }, true)).toBe("abc");
    expect(sessionCookieHelper.readToken({ guantera: "abc" }, true)).toBeNull();
    expect(sessionCookieHelper.readToken({ guantera: "" }, false)).toBeNull();
    expect(sessionCookieHelper.readToken({}, false)).toBeNull();
  });
});
