<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- App data flows through `src/lib/volta-store.tsx` (signed-in users → Lovable Cloud tables with per-user RLS; guest mode → localStorage); pages never call the database directly, so both modes stay in sync.
- The Volti mascot is a hand-ported SVG component (`src/components/volta/Mascot.tsx`) with stage/color props; keep it as code, not raster images, to match the Figma Make prototype exactly.
- Payments: Stripe via `src/lib/stripe.server.ts` gateway client; webhook at `src/routes/api/public/payments/webhook.ts` writes `subscriptions`; Premium status read through volta-store (why: keeps sandbox/live filtering in one place).
- Authentication email uses the managed SDK webhook and six scaffolded templates; shared email-safe styles keep branding consistent without an app-owned queue.
- Global request middleware and CSRF filters use the provided request context rather than server-only imports in `src/start.ts`, so the shared entry remains safe for the client bundle.
