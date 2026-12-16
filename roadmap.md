# Migration roadmap

## Tab navigation performance
- [x] Cache panel-route verification for 60 seconds, clear it on identity changes and preserve server-side checks; concurrent, expiry, rejection and sign-out race tests included.
- [x] Preload panel routes/screens, create only the active view, lazy-load compact theme artwork and remove storefront hydration mismatches.
- [x] Pass 82 tests and build checks; authenticated desktop/mobile runs opened all ten sections with zero auth requests or repeated screen downloads, fixed mobile navigation after scroll, and no storefront hydration errors.

## Payment date saving
- [x] Normalize optional suppliers across persistence paths; all 77 tests passed, including removed suppliers and chosen payment dates.
- [x] Verify paid/pending toggles, past/future date edits and reload on desktop/mobile; temporary records removed and database count confirmed zero.

## Material editing and deletion
- [x] Add editing with purchase-history preservation and confirmed deletion; 46 tests passed and authenticated desktop/mobile checks confirmed edit, reload, cancellation and deletion. Test material removed.

## Material stock bar
- [x] Replace fixed capacity with recorded purchased weight; 43 tests passed, including full unused stock and partial consumption. Real material checked on desktop/mobile without changing records.

## Available product colors
- [x] Add optional multiple colors to product creation/editing, persist them, and show them in the catalog and storefront.
- [x] Verify save, edit, reload, and mobile rendering with real authenticated access; verify public product details and remove test products; all 32 tests passed.

## Mobile panel navigation
- [x] Fix bottom navigation to the viewport, preserve safe areas, and verify scrolling, page changes, reload, and eight portrait/landscape sizes with an authenticated session.

## Requested panel cleanup
- [x] Move access to /adm, update redirects, and retain /auth as a compatibility redirect; verify desktop/mobile and protected-page redirects.
- [x] Remove fictitious dashboard totals, comparisons, and revenue goal without deleting real records; verify zero state and paid-record calculations with tests.
- [x] Verify authenticated dashboard visually — two-password login succeeds; mobile dashboard and navigation checked with real workspace data.

- [x] Inspect archive and inventory capabilities.
- [x] Preserve source screens, design, fixtures, and image assets.
- [x] Replace source routing with TanStack leaf routes and shared state.
- [x] Verify screens, cart, calculations, and management changes.
- [x] Record final coverage and handoff.
- [ ] Publish and verify live deployment — waits on owner publication.

## Supabase persistence
- [x] Create requested tables, ownership policies, public projections, and private image storage.
- [x] Connect authenticated workspace actions and public storefront without changing appearance.
- [x] Verify transactional database persistence, owner isolation, and public filtering with rollback tests; verify signed-out access and storefront on desktop/mobile.
- [x] Add password-only first screen and second fixed-password screen with server validation.
- [x] Activate and verify two-password access without manual account registration — both configured credentials open the panel, reload retains access, and sign-out revokes it.
- [x] Enable public product-image uploads — owner released the workspace policy; bucket is public, authenticated upload and unauthenticated image retrieval passed in the running app; test image removed without changing products.

## Real-data audit and performance
- [x] Replace simulated financial/report values and frozen dates, including payment forms and supplier histories; preserve real records.
- [x] Lazy-load screens, separate runtime defaults from fixtures, index child rows, memoize aggregates, and serialize nonblocking debounced saves.
- [x] Pass 29 regression tests; verify authenticated mobile/desktop pages, report filters, and edits during delayed saves persisting after reload.

## Order color selection
- [x] Add available-color selection to product orders and WhatsApp messages, keeping different colors separate in the bag.
- [x] Verify direct order links and bag checkout messages on desktop/mobile with reduced motion; 37 regression tests passed. No WhatsApp messages sent.

## Material consumption
- [x] Add debit validation, persistent withdrawal history and material history display; stock/history saved together under existing owner access rules.
- [x] Pass 54 tests and authenticated desktop/mobile checks for invalid quantities, cancellation, progress updates, reload and withdrawal history; temporary material removed and real stock unchanged.

## Customers in financial incomes
- [x] Link incomes to existing customers with an optional owner-scoped relationship, preserving previous unassigned records.
- [x] Add customer selection, creation/editing, directory, profile and received/pending history to Incomes, sharing customers with Orders.
- [x] Verify persistence, financial totals and desktop/mobile flows, including creation, editing, unlinking and deletion; temporary customer and income records removed.

## Optional contact phones
- [x] Make phone/WhatsApp optional for customer and supplier creation/editing and inline creation in orders/expenses, retaining required names and duplicate safeguards.
- [x] Pass 74 tests, including eight contact-phone checks; verify optional fields in Orders, Incomes and Expenses on desktop/mobile without changing real records.
