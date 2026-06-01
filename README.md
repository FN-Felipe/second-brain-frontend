# Second Brain — Frontend

UI + BFF (proxy) do **Second Brain**, um chatbot com RAG: indexe seus textos e
PDFs e converse com eles, com respostas em streaming e citação da fonte.

> Backend (API): [second-brain-backend](https://github.com/FN-Felipe/second-brain-backend)

## Papel deste serviço

O frontend atua como **BFF**: o navegador chama apenas as rotas `/api/*` do
Next.js, que resolvem a sessão (cookie `sid`) no servidor e repassam a requisição
ao backend com um segredo interno (`INTERNAL_API_SECRET`). O backend nunca é
exposto ao navegador — não há CORS e o identificador de sessão não pode ser forjado.

```
navegador ──/api/* (cookie sid)──▶ frontend (Next.js) ──HTTP + x-internal-secret──▶ backend (Hono)
```

## Stack

Next.js (App Router) · TypeScript estrito · Tailwind

## Pré-requisitos

- Node 20+
- O [backend](https://github.com/FN-Felipe/second-brain-backend) rodando (local em `http://localhost:4000` ou URL pública)

## Como rodar

```bash
npm install
cp .env.example .env   # BACKEND_URL já aponta para localhost:4000
npm run dev
```

O app sobe em `http://localhost:3000`. Em produção, defina `INTERNAL_API_SECRET`
idêntico ao do backend.

## Variáveis de ambiente

| Variável | O que é |
|---|---|
| `BACKEND_URL` | URL do backend (Hono). Em produção, aponte para a URL pública. |
| `INTERNAL_API_SECRET` | Segredo compartilhado com o backend (BFF). Obrigatório e idêntico ao do backend. |

## Scripts

| Script | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento Next.js |
| `npm run build` | Build de produção |
| `npm run typecheck` | Checagem de tipos (tsc) |
| `npm run lint` | ESLint |
| `npm run test:e2e` | Testes E2E (Playwright) |

## Deploy

Vercel (projeto `segundo-cerebro`). Push na `master` dispara o deploy.
