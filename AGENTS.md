<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Migrated application

- Keep original screen implementations under `src/features/gevga/screens` and route ownership in TanStack leaf files; this preserves the source experience without importing its Vite bootstrap or page switcher.
- Mount the shared workspace provider in the root layout; authenticated Query loaders hydrate it and transactional, revision-checked diffs persist explicit edits without seeding demo records.
- Compute dashboard and financial overview indicators through the shared cashflow utility using paid records and the workspace clock; this keeps indicators aligned with the chart without fabricated base balances.
- Store source photos as Lovable asset pointers and use their CDN URLs; source-only `/src/assets` URLs do not survive publication.
- Preserve the imported appearance system and its source-compatible Button variant; migration should not redesign the original controls.
- Anchor mobile panel navigation to the viewport and reserve its safe-area-inclusive height in the scroll container; browser chrome and scrolling must not push navigation outside the screen.
- Protect panel leaves under the pathless authenticated layout while preserving their public URL paths; server functions and RLS both require the owner and a server-issued approval for the current Supabase session.
- Validate both owner-chosen credentials against server secrets, seal only first-step proof in a short-lived HttpOnly cookie, and provision/sign in a deterministic internal Supabase owner identity only after both pass; a separate generated Auth password preserves owner RLS without requiring email registration or exposing a direct login credential.
- Public reads use invoker views over publication-only projection tables; private costs and customer/financial data never enter those projections.
- Keep seasonal theme IDs owner-namespaced and normalize nested history/item relationships through the persistence adapter; this prevents cross-owner references and preserves source screen types.
- Upload product photos only after the bucket is public and the owner session is verified; never persist data URLs or temporary signed URLs as catalog photos.

- Lazy-load panel screens and memoize workspace-derived aggregates; navigation links preload routes on intent and idle screen imports avoid click delays, while only the active view factory creates screen elements.
- Cache the client route's verified panel user for at most 60 seconds and invalidate it on identity changes/sign-out, including in-flight responses; protected server functions still verify every write.
- Delay snapshot encoding until a debounced explicit edit and serialize saves using the confirmed revision; in-flight edits must receive a subsequent save without disabling the page.
- Derive report categories from paid expenses and rank recorded units from completed orders in the selected period; historical per-product revenue/margins are omitted because orders contain no line-level financial history.
- Keep runtime defaults separate from test fixtures and index child persistence rows by parent before decoding; no sample records enter the app bundle and relationship assembly stays linear.
- Store available product colors as an optional list mapped to a database array and included in the public projection; this preserves named colors across edits without exposing private fields.

- Track selected color separately from notes in storefront order items and merge only matching product/color/note variants; direct and bag WhatsApp orders must preserve each chosen color.
- Calculate material stock bars from purchased roll quantities and package weight, falling back to one package without history; unused stock must not be compared to a fixed demo capacity.

- Apply material edits through shared state helpers preserving existing purchase history and stock thresholds; confirmed deletion removes only the selected material and its child purchase rows through the snapshot adapter.

- Store withdrawals on the material row and save stock/history in the same revision-checked transaction; edits preserve history and deletion removes it with the material.
- Format calendar dates through the shared date formatter, accepting date-only and timestamp values without shifting the recorded day; database timestamps must never leak into date labels.
- Reuse the shared customer directory for income links and keep linked names synchronized on customer edits; optional links preserve older unassigned incomes and owner-scoped foreign keys prevent cross-owner references.
- Compute customer financial profiles only from linked income entries, separating received from pending amounts; orders alone must not create financial receipts.

- Allow empty phone strings in every customer and supplier form, including inline creation; names remain required and blank phones must not match duplicates.
- Normalize absent supplier names to empty strings in every supplier-bearing persistence row; optional supplier removal must not generate nulls for required database text columns or roll back chosen payment dates.
