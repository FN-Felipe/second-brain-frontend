import { forwardToBackend } from "@/lib/backend";
import { rotateSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST() {
  const { previous } = await rotateSession();

  if (previous) {
    await forwardToBackend("/session/reset", previous, { method: "POST" }).catch(
      () => null,
    );
  }

  return Response.json({ ok: true });
}
