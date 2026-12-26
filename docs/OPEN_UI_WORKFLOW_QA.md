# Zanshop workflow and interaction verification
## Interaction references
The Open UI gallery is a design reference, not a runtime dependency or source of copied assets. The app keeps its Next.js, Tailwind and Radix stack and adapts these interaction behaviors using its own components and forest-green brand.
- [Shop add-to-cart (1661625660)](https://github.com/21ar/open-ui/blob/main/guides/references/1661625660/DESIGN.md): button feedback and persistent cart shortcut with quantity and subtotal.
- [Shop cart sheet (1935488273)](https://github.com/21ar/open-ui/blob/main/guides/references/1935488273/DESIGN.md): focus-trapped, dismissible sheets for filters and operational actions.
- [Duolingo stepper (1488237605)](https://github.com/21ar/open-ui/blob/main/guides/references/1488237605/DESIGN.md) and [Airbnb tabs (1382587954)](https://github.com/21ar/open-ui/blob/main/guides/references/1382587954/DESIGN.md): role-aware signup progress and authentication navigation.
- [Linear context popup (1379141033)](https://github.com/21ar/open-ui/blob/main/guides/references/1379141033/DESIGN.md): operational order details, queue actions and confirmation.
- [Uber ride picker (1466726810)](https://github.com/21ar/open-ui/blob/main/guides/references/1466726810/DESIGN.md) and [Uber verified tick (1778985105)](https://github.com/21ar/open-ui/blob/main/guides/references/1778985105/DESIGN.md): current delivery/offer, unambiguous next step and status.

## Workflow verification
| Journey | Findings corrected | Evidence |
| --- | --- | --- |
| Buyer | Catalog-first home; accurate store category filter and approved store listing; search race; quick cart access; one-store checkout with other stores retained; quote and price validation; order status/errors; profile forms | Automated checkout, quote, order and API tests. Prior production guest browsing/cart/checkout redirect verified. |
| Sign in / signup / recovery | Pending account and email confirmation, role selection and return path; form inputs, visibility and errors; stale permissions and admin account protection | Mocked auth form, callback, recovery, navigation and session tests. |
| Seller | Dashboard counts, filters and pagination; own order totals; pending verification access; product media, settings; safe dispatch and atomic idempotent withdrawals | Seller UI tests and isolated SQL withdrawal / seller protection tests. |
| Admin | Loading/error and zero-row mutation handling; pending seller approvals, moderation and atomic document verification; accessible detail and confirmation surfaces; rider privacy | Admin UI tests and isolated SQL moderation tests. |
| Driver | Applicant entry, private documents, responsive navigation, online job board, offer claim/expiry/decline, pickup/handover, wallet and tracking permissions | Driver UI/API tests and synthetic PostgreSQL lifecycle/ledger tests. |
| Data privacy/integrity | Private profile records, owner/admin checks; checkout line item and payment field guards; prevented mixed-store dispatch | Isolated SQL tests for profile and order permissions; live schema introspection. |

## Limits and verification gates
- Existing delivery architecture has one pickup/store per order. Cart supports different stores but checks out one store at a time, with fee quoted separately. Existing cross-store orders require support coordination instead of silently misrouting them.
- No real customer account was created, no real order/payment/withdrawal was submitted, and no real verification decision was made during testing. Email delivery, live mobile-money settlement, real GPS and physical pickup/handover still need a controlled test account/sandbox.
- The database migration files named 20261226115135 through 20261226115830 must be applied in ascending order to the linked database, with the production schema inspected first. These are schema/policy and transactional-function changes, not changes to existing customer records.
- `npm test`: smoke checks and Vitest. `npm run type-check`: TypeScript. `npm run build`: production compilation.
