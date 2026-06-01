"use client";

import { useEffect, useId, useRef, useState } from "react";

type Props = {
  onClose: () => void;
  onCreated: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
};

type Mode = "text" | "pdf";

const FOCUSABLE_SELECTORS =
  'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function AddDocumentDialog({ onClose, onCreated, triggerRef }: Props) {
  const [mode, setMode] = useState<Mode>("text");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const headingId = useId();

  useEffect(() => {
    const trigger = triggerRef.current;
    titleInputRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      trigger?.focus();
    };
  }, [onClose, triggerRef]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      let res: Response;
      if (mode === "pdf") {
        if (!file) throw new Error("Selecione um arquivo PDF.");
        const form = new FormData();
        form.append("file", file);
        res = await fetch("/api/documents", { method: "POST", body: form });
      } else {
        res = await fetch("/api/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, content }),
        });
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Falha ao adicionar documento.");
      }

      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit =
    mode === "pdf" ? Boolean(file) : Boolean(title.trim() && content.trim());

  const titleId = `${headingId}-title`;
  const titleInputId = `${headingId}-title-input`;
  const contentId = `${headingId}-content`;
  const fileId = `${headingId}-file`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-lg border border-neutral-800 bg-neutral-950 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={titleId} className="mb-4 text-lg font-semibold">
          Adicionar documento
        </h2>

        <div
          role="group"
          aria-label="Tipo de documento"
          className="mb-4 flex gap-1 rounded-md bg-neutral-900 p-1 text-sm"
        >
          <button
            type="button"
            onClick={() => setMode("text")}
            aria-pressed={mode === "text"}
            className={`min-h-11 flex-1 rounded px-3 py-1.5 focus-ring ${
              mode === "text" ? "bg-neutral-700 text-neutral-100" : "text-neutral-400"
            }`}
          >
            Texto
          </button>
          <button
            type="button"
            onClick={() => setMode("pdf")}
            aria-pressed={mode === "pdf"}
            className={`min-h-11 flex-1 rounded px-3 py-1.5 focus-ring ${
              mode === "pdf" ? "bg-neutral-700 text-neutral-100" : "text-neutral-400"
            }`}
          >
            PDF
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === "text" ? (
            <>
              <label
                htmlFor={titleInputId}
                className="mb-1 block text-sm text-neutral-400"
              >
                Título
              </label>
              <input
                ref={titleInputRef}
                id={titleInputId}
                className="mb-4 w-full rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 text-base disabled:opacity-50 focus-ring md:text-sm"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Notas da reunião"
                disabled={submitting}
              />

              <label
                htmlFor={contentId}
                className="mb-1 block text-sm text-neutral-400"
              >
                Conteúdo
              </label>
              <textarea
                id={contentId}
                className="mb-4 h-32 w-full resize-none rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 text-base disabled:opacity-50 focus-ring md:h-48 md:text-sm"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Cole o texto aqui…"
                disabled={submitting}
              />
            </>
          ) : (
            <div className="mb-4">
              <label
                htmlFor={fileId}
                className="mb-1 block text-sm text-neutral-400"
              >
                Arquivo PDF (máx. 10 MB)
              </label>
              <input
                id={fileId}
                type="file"
                accept="application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                disabled={submitting}
                className="w-full text-sm text-neutral-400 file:mr-3 file:rounded-md file:border-0 file:bg-neutral-800 file:px-3 file:py-2 file:text-sm file:text-neutral-100 focus-ring"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="mb-3 text-sm text-red-400">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-11 rounded-md px-4 py-2 text-sm text-neutral-400 hover:text-neutral-200 disabled:opacity-50 focus-ring"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || !canSubmit}
              aria-busy={submitting}
              aria-disabled={submitting || !canSubmit}
              className="min-h-11 rounded-md bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-white disabled:opacity-50 focus-ring"
            >
              {submitting ? "Processando…" : "Adicionar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
