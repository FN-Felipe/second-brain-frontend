"use client";

import { useEffect, useRef, useState } from "react";

export function SessionGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    fetch("/api/session", { method: "POST" })
      .catch(() => null)
      .finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex h-dvh items-center justify-center bg-neutral-950"
      >
        <p className="text-sm text-neutral-400">Iniciando sessão…</p>
      </div>
    );
  }

  return <>{children}</>;
}
