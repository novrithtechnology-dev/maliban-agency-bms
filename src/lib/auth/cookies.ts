import { cookies } from "next/headers";
import { AUTH_CONSTANTS } from "@/modules/auth/auth.constants";

export async function setSessionCookie(
  token: string,
  expiresAt: Date,
) {
  const cookieStore = await cookies();

  cookieStore.set(AUTH_CONSTANTS.SESSION.COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getSessionCookie() {
  const cookieStore = await cookies();

  return cookieStore.get(
    AUTH_CONSTANTS.SESSION.COOKIE_NAME,
  )?.value;
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();

  cookieStore.set(AUTH_CONSTANTS.SESSION.COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}