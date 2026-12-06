import AccountService from "@/services/accountService";
import ApiService from "@/services/apiService";

import { apiOk } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/apiService");

const mockRequest = jest.mocked(ApiService.request);

describe("AccountService", () => {
  beforeEach(() => {
    mockRequest.mockResolvedValue(apiOk({ email: "ana@mail.com" }));
  });

  it("createAccount should call POST /accounts and return the result unchanged", async () => {
    const result = apiOk({ email: "ana@mail.com" }, 201);
    mockRequest.mockResolvedValue(result);
    expect(await AccountService.createAccount("ana@mail.com", "auto1234")).toBe(result);
    expect(mockRequest).toHaveBeenCalledWith("POST", "/accounts", {
      email: "ana@mail.com",
      password: "auto1234",
    });
  });

  it("resendConfirmation should call POST /accounts/confirmation-emails", async () => {
    await AccountService.resendConfirmation("ana@mail.com");
    expect(mockRequest).toHaveBeenCalledWith("POST", "/accounts/confirmation-emails", {
      email: "ana@mail.com",
    });
  });

  it("confirmEmail should call POST /accounts/confirmations", async () => {
    await AccountService.confirmEmail("tok");
    expect(mockRequest).toHaveBeenCalledWith("POST", "/accounts/confirmations", { token: "tok" });
  });

  it("requestPasswordReset should call POST /password-resets/emails", async () => {
    await AccountService.requestPasswordReset("ana@mail.com");
    expect(mockRequest).toHaveBeenCalledWith("POST", "/password-resets/emails", {
      email: "ana@mail.com",
    });
  });

  it("checkPasswordReset should call POST /password-resets/checks", async () => {
    await AccountService.checkPasswordReset("tok");
    expect(mockRequest).toHaveBeenCalledWith("POST", "/password-resets/checks", { token: "tok" });
  });

  it("resetPassword should call POST /password-resets", async () => {
    await AccountService.resetPassword("tok", "nueva1234");
    expect(mockRequest).toHaveBeenCalledWith("POST", "/password-resets", {
      token: "tok",
      password: "nueva1234",
    });
  });

  it("logout should call DELETE /sessions/current", async () => {
    await AccountService.logout();
    expect(mockRequest).toHaveBeenCalledWith("DELETE", "/sessions/current");
  });

  it("deleteAccount should call POST /me/deletion", async () => {
    await AccountService.deleteAccount("auto1234");
    expect(mockRequest).toHaveBeenCalledWith("POST", "/me/deletion", { password: "auto1234" });
  });

  it("login should call POST /sessions", async () => {
    await AccountService.login("ana@mail.com", "auto1234");
    expect(mockRequest).toHaveBeenCalledWith("POST", "/sessions", {
      email: "ana@mail.com",
      password: "auto1234",
    });
  });

  it("getProfile should call GET /me/profile and return the result unchanged", async () => {
    const result = apiOk({ email: "ana@mail.com", pendingEmail: null });
    mockRequest.mockResolvedValue(result);
    expect(await AccountService.getProfile()).toBe(result);
    expect(mockRequest).toHaveBeenCalledWith("GET", "/me/profile");
  });

  it("requestEmailChange should call POST /me/email-changes with the new email and the password", async () => {
    await AccountService.requestEmailChange("ana.perez@mail.com", "auto1234");
    expect(mockRequest).toHaveBeenCalledWith("POST", "/me/email-changes", {
      email: "ana.perez@mail.com",
      password: "auto1234",
    });
  });

  it("confirmEmailChange should call POST /email-changes/confirmations", async () => {
    await AccountService.confirmEmailChange("tok");
    expect(mockRequest).toHaveBeenCalledWith("POST", "/email-changes/confirmations", {
      token: "tok",
    });
  });

  it("changePassword should call PUT /me/password with both passwords", async () => {
    await AccountService.changePassword("auto1234", "moto5678");
    expect(mockRequest).toHaveBeenCalledWith("PUT", "/me/password", {
      password: "auto1234",
      newPassword: "moto5678",
    });
  });
});
