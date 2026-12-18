# Equity Pulse Research Desk

Internal Next.js 15 (App Router) + Supabase app for the Equity Pulse sales team. Read `docs/ARCHITECTURE.md` first.

## Rules
- Signal maths lives in TradingView (`pine/ep_delta_reversal.pine`, `request.footprint()`). The app only stores and shows what the webhook sends. Never compute signals from standard volume.
- Do not use the TradingView MCP server for app data: its terms are personal use only.
- All pages except `/login`, `/auth/confirm` and `/api/webhook/*` require a session (see `src/middleware.ts`).
- Service-role client (`src/lib/supabase/admin.ts`) only in trusted server code: the webhook and admin-checked Team actions.
- Schema changes go in `supabase/schema.sql` (idempotent) and must keep RLS on every table.
- Before pushing: `npm run lint && npm run typecheck && npm test && npm run build`. Add tests for new logic in `src/lib/*.test.ts`.
- Hosting is the owner's own server (Docker or standalone Node). Keep `output: "standalone"` and the Dockerfile working.
