import { forwardToBackend } from "@/lib/backend";
import { getSessionId } from "@/lib/session";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessionId = await getSessionId();
  if (!sessionId) {
    return Response.json({ error: "Sessão não iniciada." }, { status: 409 });
  }

  const { id } = await params;
  return forwardToBackend(`/documents/${encodeURIComponent(id)}`, sessionId, {
    method: "DELETE",
  });
}
