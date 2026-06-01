import { forwardToBackend } from "@/lib/backend";
import { getSessionId } from "@/lib/session";

export async function GET() {
  const sessionId = await getSessionId();
  if (!sessionId) {
    return Response.json({ documents: [] });
  }
  return forwardToBackend("/documents", sessionId);
}

export async function POST(request: Request) {
  const sessionId = await getSessionId();
  if (!sessionId) {
    return Response.json({ error: "Sessão não iniciada." }, { status: 409 });
  }

  const body = await request.arrayBuffer();

  return forwardToBackend("/documents", sessionId, {
    method: "POST",
    body,
    contentType: request.headers.get("content-type"),
  });
}
