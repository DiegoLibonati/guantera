import type { ApiResult, EmailResponse, PendingEmailResponse } from "@/types/api";
import type { Profile } from "@/types/app";

import ApiService from "@/services/apiService";

const AccountService = {
  createAccount: (email: string, password: string): Promise<ApiResult<EmailResponse>> =>
    ApiService.request<EmailResponse>("POST", "/accounts", { email, password }),

  resendConfirmation: (email: string): Promise<ApiResult<EmailResponse>> =>
    ApiService.request<EmailResponse>("POST", "/accounts/confirmation-emails", { email }),

  confirmEmail: (token: string): Promise<ApiResult<EmailResponse>> =>
    ApiService.request<EmailResponse>("POST", "/accounts/confirmations", { token }),

  login: (email: string, password: string): Promise<ApiResult<EmailResponse>> =>
    ApiService.request<EmailResponse>("POST", "/sessions", { email, password }),

  requestPasswordReset: (email: string): Promise<ApiResult<null>> =>
    ApiService.request<null>("POST", "/password-resets/emails", { email }),

  checkPasswordReset: (token: string): Promise<ApiResult<null>> =>
    ApiService.request<null>("POST", "/password-resets/checks", { token }),

  resetPassword: (token: string, password: string): Promise<ApiResult<null>> =>
    ApiService.request<null>("POST", "/password-resets", { token, password }),

  logout: (): Promise<ApiResult<null>> => ApiService.request<null>("DELETE", "/sessions/current"),

  deleteAccount: (password: string): Promise<ApiResult<null>> =>
    ApiService.request<null>("POST", "/me/deletion", { password }),

  getProfile: (): Promise<ApiResult<Profile>> => ApiService.request<Profile>("GET", "/me/profile"),

  requestEmailChange: (email: string, password: string): Promise<ApiResult<PendingEmailResponse>> =>
    ApiService.request<PendingEmailResponse>("POST", "/me/email-changes", { email, password }),

  confirmEmailChange: (token: string): Promise<ApiResult<EmailResponse>> =>
    ApiService.request<EmailResponse>("POST", "/email-changes/confirmations", { token }),

  changePassword: (password: string, newPassword: string): Promise<ApiResult<null>> =>
    ApiService.request<null>("PUT", "/me/password", { password, newPassword }),
};

export default AccountService;
