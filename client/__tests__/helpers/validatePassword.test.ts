import { validatePassword } from "@/helpers/validatePassword";

const family = "\u{1F468}‍\u{1F469}‍\u{1F467}";
const nandu = "ñandú123";
const nanduNfd = "ñandú123";

describe("validatePassword", () => {
  describe("new", () => {
    it("should return passwordRequired for an empty password", () => {
      expect(validatePassword("", "new")).toEqual({ ok: false, error: "passwordRequired" });
    });

    it("should return passwordTooShort for 7 characters", () => {
      expect(validatePassword("auto123", "new")).toEqual({ ok: false, error: "passwordTooShort" });
    });

    it("should return passwordTooLong for 65 graphemes", () => {
      expect(validatePassword("a".repeat(65), "new")).toEqual({
        ok: false,
        error: "passwordTooLong",
      });
    });

    it.each(["auto1234", "Auto1234", nandu, "a".repeat(64), "  auto1234  ", "€".repeat(8)])(
      "should accept %p without trimming",
      (raw) => {
        expect(validatePassword(raw, "new")).toEqual({ ok: true, value: raw });
      }
    );

    it("should count graphemes", () => {
      expect(validatePassword(family.repeat(8), "new")).toEqual({
        ok: true,
        value: family.repeat(8),
      });
      expect(validatePassword(family.repeat(7), "new")).toEqual({
        ok: false,
        error: "passwordTooShort",
      });
    });

    it("should accept NFD and return NFC", () => {
      expect(validatePassword(nanduNfd, "new")).toEqual({ ok: true, value: nandu });
    });
  });

  describe("current", () => {
    it("should return passwordRequired only for an empty password", () => {
      expect(validatePassword("", "current")).toEqual({ ok: false, error: "passwordRequired" });
      expect(validatePassword("auto123", "current")).toEqual({ ok: true, value: "auto123" });
    });
  });
});
