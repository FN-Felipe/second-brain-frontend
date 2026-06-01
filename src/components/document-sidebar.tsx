"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { DocumentSummary } from "@/lib/types";

import { AddDocumentDialog } from "./add-document-dialog";

const STATUS_LABEL: Record<DocumentSummary["status"], string> = {
  processing: "Processando…",
  ready: "Pronto",
  error: "Erro",
};

const STATUS_COLOR: Record<DocumentSummary["status"], string> = {
  processing: "text-amber-400",
  ready: "text-emerald-400",
  error: "text-red-400",
};

type Props = {
  open: boolean;
  onClose: () => void;
};

const FOCUSABLE_SELECTORS =
  'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function DocumentSidebar({ open, onClose }: Props) {
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/documents");
      if (!res.ok) throw new Error("Falha ao carregar documentos.");
      const data = await res.json();
      setDocuments(data.documents);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setMounted(true);
    mainRef.current = document.getElementById("main-content") as HTMLElement | null;
  }, []);

  useEffect(() => {
    if (!open) return;

    const sidebar = sidebarRef.current;
    if (!sidebar) return;

    const focusable = sidebar.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS);
    focusable[0]?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (document.querySelector('[role="dialog"]')) return;
        onClose();
        return;
      }
      if (e.key !== "Tab") return;

      const currentFocusable = sidebar!.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS);
      const firstEl = currentFocusable[0];
      const lastEl = currentFocusable[currentFocusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstEl) {
          e.preventDefault();
          lastEl?.focus();
        }
      } else {
        if (document.activeElement === lastEl) {
          e.preventDefault();
          firstEl?.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    const main = mainRef.current;
    if (main) main.inert = true;

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (main) main.inert = false;
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      const hamburger = document.querySelector<HTMLElement>('[aria-controls="document-sidebar"]');
      if (hamburger && hamburger.offsetParent !== null) hamburger.focus();
    }
  }, [open]);

  async function handleDelete(id: string) {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    await fetch(`/api/documents/${id}`, { method: "DELETE" });
  }

  const listContent = (() => {
    if (loading) {
      return (
        <p role="status" aria-live="polite" className="p-4 text-sm text-neutral-400">
          Carregando documentos…
        </p>
      );
    }
    if (error) {
      return (
        <p role="alert" className="p-4 text-sm text-red-400">
          {error}
        </p>
      );
    }
    if (documents.length === 0) {
      return (
        <p role="status" className="p-4 text-sm text-neutral-400">
          Nenhum documento ainda. Adicione um para começar.
        </p>
      );
    }
    return null;
  })();

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        id="document-sidebar"
        ref={sidebarRef}
        aria-label="Documentos"
        className={`sidebar-transition fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85%] flex-col border-r border-neutral-800 bg-neutral-950 transition-transform duration-200 ease-out md:static md:z-auto md:max-w-none md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-800 p-4">
          <h2 className="text-sm font-semibold">Documentos</h2>
          <div className="flex items-center gap-2">
            <button
              ref={addButtonRef}
              onClick={() => setDialogOpen(true)}
              className="flex min-h-11 items-center rounded-md bg-neutral-100 px-3 text-xs font-medium text-neutral-900 hover:bg-white focus-ring"
              aria-label="Adicionar documento"
            >
              Adicionar
            </button>
            <button
              onClick={onClose}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-md text-neutral-400 hover:text-neutral-100 focus-ring md:hidden"
              aria-label="Fechar painel de documentos"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {listContent}

          {!loading && !error && documents.length > 0 && (
            <ul className="space-y-1">
              {documents.map((doc) => (
                <li
                  key={doc.id}
                  className="group rounded-md px-3 py-2 hover:bg-neutral-900"
                >
                  <div className="flex min-h-11 items-center justify-between gap-2">
                    <span className="truncate text-sm">{doc.title}</span>
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="flex min-h-11 items-center text-xs text-neutral-400 opacity-0 motion-safe:transition focus-visible:opacity-100 group-hover:opacity-100 hover:text-red-400 focus-ring"
                      aria-label={`Remover documento ${doc.title}`}
                    >
                      Remover
                    </button>
                  </div>
                  <span
                    className={`text-xs ${STATUS_COLOR[doc.status]}`}
                    aria-label={`Status: ${STATUS_LABEL[doc.status]}`}
                  >
                    {STATUS_LABEL[doc.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

      </aside>

      {mounted && dialogOpen &&
        createPortal(
          <AddDocumentDialog
            triggerRef={addButtonRef}
            onClose={() => setDialogOpen(false)}
            onCreated={load}
          />,
          document.body,
        )}
    </>
  );
}
