# Chenggao AI Editor (成稿) · Citation-Grounded Science & Education Writing Studio

> **30-Second Summary:** A full-stack **Next.js 16 + React 19 + TypeScript + Cloudflare Workers/D1** editorial workbench built for science educators and technical writers, featuring **xAI Grok (`api.x.ai/v1`) as the default AI editor**, locked fact-protection blocks, automated **dropped-citation `[n]` detection**, side-by-side block diffs, 20-step version history, and rich-text/HTML/Markdown export.

[![xAI Grok Default](https://img.shields.io/badge/Default_AI-xAI_Grok_(grok--4)-0284c7?style=for-the-badge)](./app/api/ai/route.ts)
[![Next.js 16 + Cloudflare](https://img.shields.io/badge/Stack-Next.js_16_%2B_Cloudflare_Workers-111827?style=for-the-badge)](./package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](./LICENSE)

> **中文简介：** 成稿 AI 创作与核对工作台基于 Next.js 16 + React 19 + TypeScript + Cloudflare Workers 构建，默认接入 **xAI Grok (`api.x.ai/v1`)**，聚焦科普/教育长文写作中「AI 改写易丢引用、易篡改关键事实范围」的真实痛点，提供锁定事实段落、自动检测丢失 `[n]` 引用编号、逐块 Diff 审阅、20 步版本回溯与一键导出富文本/HTML/Markdown。

---

## Architecture Pipeline

![Chenggao AI Editor Architecture](./docs/architecture.svg)

---

## Who Uses It & What Problem It Solves

- **Target Users:** STEM educators, popular-science columnists, and WeChat Official Account editors publishing evidence-backed technical articles (for example, mathematical proof explainers with primary-source citations).
- **Concrete Problem:** Standard chat-based AI rewriters silently overwrite whole articles, strip inline citation markers (`[1]`, `[2]`), or overstate qualified mathematical/scientific claims (e.g., turning *"conditional on GRH / verified up to X"* into *"unconditionally proven"*).
- **Engineering Solution:** Chenggao treats an article as typed, lockable blocks (`heading`, `paragraph`, `quote`) paired with immutable source records. Every AI edit passes through a strict JSON schema gate in [`app/api/ai/route.ts`](./app/api/ai/route.ts) and a human-in-the-loop diff modal before touching the draft.

---

## How It Uses xAI Grok (Live Code & Grok for Builders Plan)

### 1. Live Grok API Integration ([`app/api/ai/route.ts`](./app/api/ai/route.ts) & [`app/page.tsx`](./app/page.tsx))
- **Default Provider (`xai` / `grok-4`):** [`app/api/ai/route.ts`](./app/api/ai/route.ts) routes `provider: "xai"` directly to `https://api.x.ai/v1/chat/completions` with a strict 55s abort timeout, 120KB payload limit, prompt-injection isolation (`blocks` vs. read-only `context`), and an allowlist rejecting edits to locked or unknown block IDs.
- **Dropped-Citation Guard (`findDroppedCitations`):** Before returning suggestions to the client, the route diffs every proposed block against its original `[n]` citation markers and emits `citationWarnings`—surfaced as a warning banner inside the Diff modal in [`app/page.tsx`](./app/page.tsx).
- **In-Memory BYOK Security:** User API keys remain in React state memory only (never written to `localStorage` or server databases).

### 2. Concrete Problems We Plan to Solve with Grok API & Grok Build
- **Problem A — Silent Claim-Scope Inflation in STEM Writing:** Even when `[n]` citation tags survive, rewrites can subtly broaden scope qualifiers (*"assuming GRH"* → *"proven"*).
  - *Plan:* Use **Grok Build** to expand [`tests/editor.test.mjs`](./tests/editor.test.mjs) into a multi-provider regression harness testing qualifier preservation and HTML/XSS export sanitization across `vinext`/Cloudflare Worker boundaries, and add a **Grok API (`grok-4`)** pre-export fact-consistency check against `article.sources`.
- **Problem B — Automated Source-Claim Verification Pipeline:** Add a per-source verification helper via **Grok API** in the "Sources & Evidence" inspector (`panel === 'sources'`) to cross-check each `claim` against its cited snippet and record structured review notes.

---

## Repository Structure

| Path | Purpose |
| :--- | :--- |
| [`app/api/ai/route.ts`](./app/api/ai/route.ts) | Server API route for xAI Grok (`api.x.ai/v1`), DeepSeek, Anthropic, OpenAI + `findDroppedCitations` guard |
| [`app/page.tsx`](./app/page.tsx) | Block editor canvas, locked fact guards, AI settings modal (`xai`/`grok-4` default), diff review, 20-version history |
| [`lib/editor.ts`](./lib/editor.ts) | Document schema validation, `checks()` audit engine, Markdown/HTML/WeChat exporters |
| [`components/visual-studio.tsx`](./components/visual-studio.tsx) | Custom typography theme studio & inline illustration inserter |
| [`tests/editor.test.mjs`](./tests/editor.test.mjs) | Node.js test suite covering XSS escaping, source checks, and mocked `api.x.ai/v1` + citation-warning assertions |
| [`worker/index.ts`](./worker/index.ts) & [`db/`](./db/) | Cloudflare Worker production entrypoint & Drizzle ORM D1 schema scaffolding |

---

## Quick Start

### Prerequisites
- Node.js `>=22.13.0`

### Install, Test, and Run Locally
```bash
# 1. Install dependencies
npm run install:ci

# 2. Run unit tests (including mocked xAI Grok route & citation-drop guard tests)
node --experimental-strip-types --test tests/editor.test.mjs

# 3. Start local dev server (http://localhost:5173)
npm run dev
```

### Using with xAI Grok
1. Open the app in your browser and click **`AI 连接设置` (AI Connection Settings)** at the bottom-left.
2. **`xAI Grok (api.x.ai)`** and **`grok-4`** are pre-selected by default—paste your `xai-...` API key (kept in page memory only).
3. Click any unlocked paragraph (or select full unlocked article), enter an editing instruction, and click **`生成修改建议`**. Review the side-by-side diff and any citation-drop warnings before accepting.
