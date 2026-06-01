"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useId, useRef, useState } from "react";

type SourceMeta = {
  sources?: { title: string; similarity: number }[];
};

export function Chat() {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });

  const busy = status === "submitted" || status === "streaming";
  const inputId = useId();
  const lastSettledCountRef = useRef(0);
  const announceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === "ready" && messages.length > lastSettledCountRef.current) {
      lastSettledCountRef.current = messages.length;
      const last = messages[messages.length - 1];
      if (last && last.role === "assistant" && announceRef.current) {
        const text = last.parts
          .filter((p) => p.type === "text")
          .map((p) => (p as { text: string }).text)
          .join("");
        announceRef.current.textContent = text.slice(0, 300);
      }
    }
  }, [status, messages]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    void sendMessage({ text });
    setInput("");
  }

  const statusMessage = busy
    ? "Gerando resposta…"
    : error
      ? "Erro ao gerar resposta. Tente novamente."
      : "";

  return (
    <div className="flex h-full flex-1 flex-col">
      <div
        ref={announceRef}
        role="log"
        aria-live="off"
        aria-atomic="false"
        className="sr-only"
        aria-label="Resposta do assistente"
      />

      <div
        role="status"
        aria-live={error ? "assertive" : "polite"}
        aria-atomic="true"
        className="sr-only"
      >
        {statusMessage}
      </div>

      <div
        role="log"
        aria-label="Conversa"
        aria-live="polite"
        aria-relevant="additions"
        className="flex-1 space-y-4 overflow-y-auto p-4 md:p-6"
      >
        {messages.length === 0 && (
          <div className="flex h-full items-center justify-center text-center">
            <p className="max-w-sm text-sm text-neutral-400">
              Faça uma pergunta sobre seus documentos. As respostas citam as
              fontes usadas.
            </p>
          </div>
        )}

        {messages.map((message) => {
          const text = message.parts
            .filter((p) => p.type === "text")
            .map((p) => (p as { text: string }).text)
            .join("");
          const meta = message.metadata as SourceMeta | undefined;
          const sources = meta?.sources ?? [];
          const isUser = message.role === "user";
          const senderLabel = isUser ? "Você" : "Assistente";

          return (
            <div
              key={message.id}
              className={isUser ? "text-right" : "text-left"}
            >
              <div
                role="article"
                aria-label={`${senderLabel}: ${text.slice(0, 80)}${text.length > 80 ? "…" : ""}`}
                className={`inline-block max-w-[85%] break-words whitespace-pre-wrap rounded-lg px-4 py-2 text-sm md:max-w-[80%] ${
                  isUser
                    ? "bg-neutral-100 text-neutral-900"
                    : "bg-neutral-900 text-neutral-100"
                }`}
              >
                {text || (busy ? "…" : "")}
              </div>

              {!isUser && sources.length > 0 && (
                <details className="mt-1 text-left text-xs text-neutral-400">
                  <summary
                    className="cursor-pointer hover:text-neutral-300 focus-ring"
                    aria-label={`${sources.length} fonte${sources.length > 1 ? "s" : ""} consultada${sources.length > 1 ? "s" : ""} — clique para expandir`}
                  >
                    {sources.length} fonte{sources.length > 1 ? "s" : ""}
                  </summary>
                  <ul className="mt-1 space-y-0.5 pl-4">
                    {sources.map((s, i) => (
                      <li key={i}>
                        [{i + 1}] {s.title}{" "}
                        <span className="text-neutral-400">
                          ({(s.similarity * 100).toFixed(0)}%)
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          );
        })}

        {error && (
          <p role="alert" className="text-sm text-red-400">
            Erro ao gerar resposta. Tente novamente.
          </p>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        aria-label="Enviar mensagem"
        className="border-t border-neutral-800 p-4"
      >
        <div className="flex gap-2">
          <label htmlFor={inputId} className="sr-only">
            Mensagem
          </label>
          <input
            id={inputId}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pergunte algo sobre seus documentos…"
            disabled={busy}
            aria-disabled={busy}
            className="min-h-11 flex-1 rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 text-base disabled:opacity-50 focus-ring md:text-sm"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-disabled={busy || !input.trim()}
            className="min-h-11 rounded-md bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-white disabled:opacity-50 focus-ring"
          >
            {busy ? "Gerando…" : "Enviar"}
          </button>
        </div>
      </form>
    </div>
  );
}
