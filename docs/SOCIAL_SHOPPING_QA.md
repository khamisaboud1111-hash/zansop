# Zanshop social shopping release checks

The release starts from `24539f459358bd7a25ddd16066d8cdfdac12216c`, the deployed buyer-flow commit. No migration, live order, rider dispatch, customer message, payment or payout was made during QA.

## Browser evidence

The screenshots show local fixtures. All people, contact details, products, positions and transactions are synthetic. The map tile network was deliberately blocked during the isolated test.

![Mobile discovery, storefront and checkout](qa/shopping.webp)
![Seller review before publishing and admin orders after both handovers](qa/operations.webp)
![Rider navigation and handover for prepaid and cash orders](qa/handover.webp)

## Reproduction and outcomes

- Run `npm test`, `npx tsc --noEmit` and `npm run build` with an isolated Supabase-compatible environment. Passed 31 smoke checks, 184 Vitest tests across 40 files, type checking and the Next.js production build. Next skips lint during the build.
- Chromium used separate sessions for a buyer, unrelated buyer, approved seller, eligible rider, administrator and a new seller. Local PostgreSQL 17 with PostGIS, PostgREST and schema definitions including policies, triggers and transaction functions exercised the actual app endpoints. Local auth and storage adapters and approximate role grants limit parity with hosted Supabase. External network requests were blocked in the browser and the localhost harness allowed its own test endpoints.
- Signed in through the UI. Checked rejection of bad credentials. Registered a seller, entered a handle and business phone, then reached verification. With an approved seller, completed the four product steps, uploaded a synthetic PNG and published Kikapu Bahari for TZS 27,000, stock 5. Checked the active row and primary image. Storage accepted the bytes locally. The buyer used the same fixture at a local URL because the image optimizer restricts loopback storage. Production storage policy and email delivery remain unverified.
- Checked the English feed, Swahili at 320px, 390px mobile and 1440px desktop, area selection, exact @bahari lookup, a missing handle, product search, storefront and product. Tested both Buy now and the bag. Checked totals against a TZS 3,000 delivery fee.
- Submitted an online order with a synthetic pin. A deterministic Flutterwave stand-in supplied checkout and verification responses. The app webhook rejected a bad signature (401) and a mismatched amount (422), accepted the correct event (200) and acknowledged replay without another confirmation. The local database confirmation function set the order to confirmed. No provider sandbox credentials or bank settlement were tested. Online initiation is disabled on preview.
- Packed and dispatched, accepted as the eligible rider, confirmed pickup and verified the buyer and admin saw the order advance. Confirmed waiting and a dated last-known position after a simulated GPS update. The unrelated buyer received 404 on the order and tracking routes and was redirected away from admin. Real devices, external routing, background GPS and map tile coverage remain unverified.
- Completed prepaid handover with zero due. Repeated checkout with cash on delivery, saved address and no pin, then seller confirmation, packing, dispatch, acceptance, pickup and handover. Checked the missing-pin fallback. The screen distinguished TZS 30,000 cash due from TZS 3,000 rider earnings. Buyer and admin saw both delivered. Repeated completion produced no additional rider credit. Two trips credited exactly TZS 6,000 across two rider ledger rows. Cash remained unverified.
- Opened admin dashboard, orders, deliveries, sellers, verification, riders, products and commissions. Some existing admin translations remain Swahili.

## Design and component sources

The original dhow, sails and sun are editable SVG paths. Light and dark lockups include an outlined Manrope wordmark. Previous assets remain available for rollback. [DM Sans](https://github.com/googlefonts/dm-fonts) and [Manrope](https://github.com/sharanda/manrope) are local Latin variable fonts with SIL OFL files in `src/app/fonts`.

[Open UI](https://github.com/21ar/open-ui) informed interaction research only. No implementation or media was copied. The area picker reuses the project's [shadcn Sheet](https://ui.shadcn.com/docs/components/radix/sheet) pattern on [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) 1.1.23. Account actions use the existing Radix dropdown menu 2.1.24. Both [shadcn/ui](https://github.com/shadcn-ui/ui) and [Radix Primitives](https://github.com/radix-ui/primitives) use MIT licensing. The implementation keeps visible keyboard focus, reduced motion and large touch controls. No new runtime dependency was added.

## Operational limits

Delivery status, cash receipt, rider fees and merchant settlement are separate. The existing backend ledger rules were retained. Confirm responsibility for cash collection, proof, reconciliation, merchant settlement and disputes before treating a completed cash trip as paid. No automatic cash verification was introduced.

The rider app polls limited offer fields every ten seconds while online, refreshes on return to the tab and checks ownership on the buyer tracking endpoint. Database-level enforcement of which rider may see an address before acceptance requires a separate reviewed permissions change. This branch makes no production schema changes.

## Hosted interaction follow-up — 2026-12-27

After the social-shopping release a live PostgREST GET on `deliveries` returned 400, and the database recorded SQLSTATE 22P02 for the invalid `delivery_status` value `failed`. The rider history screen was querying this non-existent enum value. The history query now uses delivered, cancelled, declined and timed_out, the real terminal statuses; the filter and labels distinguish unfinished trips without awarding earnings. The regression asserts the exact status list and exercises completed/not-completed filters. All 184 Vitest and 31 smoke checks and TypeScript checking passed. The production guest browser independently exercised product photos, adding a pair of shoes to the bag, incrementing and decrementing quantity with correct totals and reaching the sign-in screen from checkout; no live order was created. Hosted signed-in role tests require dedicated test accounts.

Additional live guest interactions: price sort correctly reordered all seven products, fashion filter returned three, search for Viatu returned one match, seller storefront opened with seven products, and its share button copied the correct storefront URL. The displayed WhatsApp href used a local leading-zero phone, which violates WhatsApp's international click-to-chat format. The shared helper now normalizes Tanzanian numbers to international digits, rejects missing/malformed numbers, and suppresses invalid links on storefront, admin sellers and order tracking. No WhatsApp message was sent. All 186 Vitest and 31 smoke checks and TypeScript checking passed.

### Hosted acceptance pass — 27 December 2026
- Signed into the four owner-authorized buyer, seller, administrator and rider accounts through the production web interface. No credentials are recorded here.
- Buyer: opened a listing, used its message-seller link, sent a clearly labeled QA message, and later saw the seller's QA reply in the conversation. Both accounts could open the transcript. Opened wishlist, notifications, order history, account settings, cart, and checkout. A TZS 45,000 item plus TZS 2,000 shipping produced TZS 47,000; stopped before order submission.
- Seller: signed into the dashboard, received and replied to the buyer message, opened inventory and the four-step product editor, exercised required-field validation, opened orders and wallet. Browser file-picker automation did not complete, so hosted file upload and publication remain unverified; no listing was created or published.
- Admin: opened dashboard, orders, deliveries, sellers, verification, riders, products and commissions. The products filter showed the expected listings when switched to All. No approval, payout, or other moderation mutation was performed.
- Rider: opened dashboard, available offers, delivery history, wallet and profile. The repaired history showed completed trips and handled the not-completed filter without an error. No current trip/offer was present, so no live dispatch, GPS or handover mutation was attempted.
- The buyer already had an existing general conversation; initial room creation was separately exercised against the hosted database for an unused product under the authorized buyer role inside a rolled-back transaction. Repeated creation returned the same room, and message retrieval returned an array; no test room remained after rollback. This is a database contract test, not a second live browser interaction.
- The landing-page dhow now performs a single brief CSS entrance with a coastal-blue Manrope lockup and a reduced-motion fallback. Verified computed animation, fill, visibility and accessible name in the production browser.
- Revised the Swahili interface for clear, idiomatic Tanzanian Kiswahili, retaining official Tanzanian usage such as “nywila” and correcting broken translations. BAKITA's [terminology standardization page](https://www.bakita.go.tz/services/real-possibilities-on-enhancement-of-the-achievable-estimates-4) informed the language direction; the app has not undergone formal BAKITA certification. Set document locale to sw-TZ and improved compact text sizing and line spacing.
- Chat route validation prevents invalid UUIDs and routes the legacy support link to the real contact page. Permission errors in the conversation composer now retain the draft and explain the access failure.
- All 191 unit tests, 31 smoke checks and TypeScript passed before release. Live payment provider settlement, actual device GPS/dispatch, seller publishing, and transactional admin moderation still require controlled testing.

### Map visibility hotfix — 27 December 2026
- Reproduced the production map failure in Chrome: the OpenStreetMap tiles were individually loaded (256×256) but all shared the same screen position because a document-wide pre-hydration opacity selector overrode Leaflet's inline transforms. Scoped the reveal fallback to explicit reveal nodes and mark hydration after the client mounts. This applies to public, rider and order-tracking/admin maps without changing delivery coordinates.
- Use the official tile host and visible attribution per [OpenStreetMap's tile policy](https://operations.osmfoundation.org/policies/tiles/). Map fullscreen now permits the same origin and has an in-page fallback; the marketplace map resizes with its container, preserves the existing imagery toggle, and uses the actual imported Leaflet module when retrieving the user's location.
- Seller upload follow-up from the earlier hosted QA: selected a clearly labeled test photo, completed the four-step editor, saved only a private draft, reopened and verified the hosted 640px photo rendered, then removed the QA draft. No listing was published.
- Before release: TypeScript, 193 unit tests and 31 smoke checks passed. Live payment and active rider GPS handover remain outside this map hotfix.
