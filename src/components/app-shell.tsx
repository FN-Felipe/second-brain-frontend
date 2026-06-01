"use client";

import { useState } from "react";

import { Chat } from "./chat";
import { DocumentSidebar } from "./document-sidebar";

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-dvh overflow-hidden">
      <a href="#main-content" className="skip-link">
        Pular para o conteúdo principal
      </a>

      <DocumentSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main id="main-content" className="flex min-w-0 flex-1 flex-col" tabIndex={-1}>
        <header className="flex items-center gap-3 border-b border-neutral-800 px-4 py-4 md:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="-ml-2 flex min-h-11 min-w-11 items-center justify-center rounded-md text-neutral-400 hover:text-neutral-100 focus-ring md:hidden"
            aria-label="Abrir documentos"
            aria-expanded={sidebarOpen}
            aria-controls="document-sidebar"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <h1 className="text-lg font-bold">Second Brain</h1>
        </header>
        <Chat />
      </main>
    </div>
  );
}
