const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:4000";
const INTERNAL_SECRET = process.env.INTERNAL_API_SECRET ?? "";

type ForwardInit = {
  method?: string;
  body?: BodyInit | null;
  contentType?: string | null;
};

export async function forwardToBackend(
  path: string,
  userId: string,
  init: ForwardInit = {},
): Promise<Response> {
  const headers = new Headers();
  if (INTERNAL_SECRET) headers.set("x-internal-secret", INTERNAL_SECRET);
  if (userId) headers.set("x-sb-session-id", userId);
  if (init.contentType) headers.set("content-type", init.contentType);

  const res = await fetch(`${BACKEND_URL}${path}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body ?? undefined,
  });

  const outHeaders = new Headers();
  const contentType = res.headers.get("content-type");
  if (contentType) outHeaders.set("content-type", contentType);

  return new Response(res.body, { status: res.status, headers: outHeaders });
}
