import {
  COOKIE_MAX_AGE_SECONDS,
  COOKIE_NAME_DEV,
  COOKIE_NAME_SECURE,
} from "@/constants/vars.constant";

interface SessionCookieOptions {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge: number;
}

const cookieName = (secure: boolean): string => (secure ? COOKIE_NAME_SECURE : COOKIE_NAME_DEV);

const cookieOptions = (secure: boolean): SessionCookieOptions => ({
  httpOnly: true,
  secure,
  sameSite: "lax",
  path: "/",
  maxAge: COOKIE_MAX_AGE_SECONDS,
});

const readToken = (cookies: Record<string, string | undefined>, secure: boolean): string | null => {
  const token = cookies[cookieName(secure)];
  return token === undefined || token === "" ? null : token;
};

export const sessionCookieHelper = { cookieName, cookieOptions, readToken };
