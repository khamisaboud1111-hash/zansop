# Release QA – seller, messaging, login and delivery navigation

This follow-up improves the four-stage seller product editor, private buyer/seller chat, server-issued sign-in sessions, and the full-screen driver navigation surface. It also includes a role-by-role regression pass.

## Role coverage
| Area | Cases exercised |
|---|---|
| Buyer | Catalogue pagination and filters, real store directory, add/cart/checkout quote, per-store orders and optional GPS pin, wishlist write-failure handling, notifications, signup/recovery and sign-in routing. Contact no longer simulates an email send. Shipping uses live configured rates. |
| Seller | 12 route review; dashboard, products inventory and create/edit, approval and listing publish, orders, analytics, wallet, messages, notifications, reviews, settings and verification. Product tests use staged photo/video fixtures. |
| Admin | All 8 route components rendered with synthetic records and explicit read errors; role guard, seller/product/rider moderation, document checks and verification, order search, delivery map and commission recording. |
| Driver | Dashboard, available jobs, application, profile, delivery history and wallet, plus full-screen map, current step and handover confirmation. Real GPS permission denial, absent destination, stale/weak location, offline and fallback were tested with fixtures. |
| Messaging | Inbox search/unread, exact conversation IDs, lazy creation, retry-state retention, stable idempotency UUIDs, read receipts, input handling, realtime + polling fallback. |
| Server and access | Auth SSR response cookies, same-origin sign-in handling, chat participants, media owner writes, product moderation guards, notification ownership, checked order pin and synthetic dispatch. |

## Results
- 170 automated Vitest tests and 31 smoke checks passed after the coordinated source changes.
- TypeScript passed. Isolated PostgreSQL tests verified chat room ownership, message retry, media access, delivery pin-to-dispatch and notification deletion.
- These tests exercise synthetic application state and database fixtures, not real customer records.
- Before claiming full production certification, run a controlled staging order through buyer sign-in, seller packing, rider route and handover, and admin tracking, with real-device GPS and sandbox payment settlement. No real payments, accounts, uploads, orders, moderation, messages or withdrawals were submitted during this regression.

## Migration order
1. 20261226121900_chat_participant_integrity.sql
2. 20261226122100_product_media_owner_policies.sql
3. 20261226122700_delivery_pin.sql
4. 20261226122702_notifications_owner_delete.sql

The customer's GPS pin is optional and explicitly selected for that order. It is not saved as a default address or obtained silently. Existing orders with no coordinates use the written-address fallback.

Production routing privacy: the public OSRM demo is not used for real customer GPS pins. The full-screen map shows live location, destination, actions and an explicit external-directions link. In-app road routes and ETA can be enabled by setting NEXT_PUBLIC_ROUTING_ORIGIN to an approved HTTPS OSRM-compatible routing service; its origin is added to CSP. No demo endpoint is accepted.
