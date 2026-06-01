import { forwardToBackend } from "@/lib/backend";
import { getSessionId } from "@/lib/session";

export const maxDuration = 30;

export async function POST(request: Request) {
  const sessionId = await getSessionId();
  if (!sessionId) {
    return Response.json({ error: "Sessão não iniciada." }, { status: 409 });
  }

  const body = await request.text();

  return forwardToBackend("/chat", sessionId, {
    method: "POST",
    body,
    contentType: "application/json",
  });
}
