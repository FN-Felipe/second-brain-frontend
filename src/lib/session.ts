import { cookies } from "next/headers";

export const SESSION_COOKIE = "sid";

export async function getSessionId(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export async function rotateSession(): Promise<{ previous: string | null; next: string }> {
  const store = await cookies();
  const previous = store.get(SESSION_COOKIE)?.value ?? null;
  const next = crypto.randomUUID();

  store.set(SESSION_COOKIE, next, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });

  return { previous, next };
}
