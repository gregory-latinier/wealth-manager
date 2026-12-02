# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The owner, a single person (based in France, holds both USD and EUR assets), who checks their own net worth. The main moment is a quick daily glance, mostly on a phone with the app installed as a PWA: open it, read the total and the change since yesterday, close it. Deeper sessions (holdings, P/L, allocation, maintaining entries on the admin pages) happen too, but the glance sets the priorities. The phone is often used in public, so hiding amounts is a first-class need, stored per device.

The repo is public and others can fork and self-host (the README is written for them). They are a secondary audience: their needs do not drive design decisions.

## Product Purpose

A personal, single-owner net-worth tracker. A daily cron calls one token-protected API endpoint, which snapshots everything the owner holds. The dashboard charts how net worth evolves in USD and EUR. Success is one trustworthy number and a history without holes, with no manual daily work.

## Positioning

Not an aggregator and not a trading tool. It is a self-hosted record of one person's whole position: crypto on-chain, exchange balances, DeFi positions (Smardex, Aave), staked tokens, bank accounts, stocks and ETFs, crowdlending loans, MT5 accounts and GoMining miners, all in one total. It never fabricates a value: a failed lookup carries the last known value forward and marks it stale, and a position without a cost shows no P/L figure instead of a zero. No third party holds the data or the credentials, and exchange keys are read-only and stored encrypted.

## Operating Context

- One password, one owner, no sign-up, no 2FA. Must be served over HTTPS.
- A daily snapshot (UTC calendar date, one per day, a second run replaces the first). History is not backfilled.
- Self-hosted on cheap shared hosting (o2switch, Phusion Passenger) or anywhere Node.js and PostgreSQL run. The Fastify server serves both the API and the built React client.
- Some sources are read automatically (chains, exchanges, prices); others are typed in by the owner and kept up to date by hand (bank balances, crowdlending, staked amounts, GoMining, stock quantities).
- Each asset type has its own admin page; pages can be hidden from the menu in Settings (saved on the server, so every device agrees).

## Capabilities and Constraints

- Dashboard: latest total in USD or EUR, 1-day and 7-day change, evolution chart, holdings of any day, allocation, category cards, P/L per group and overall.
- Holdings carry a status (available, locked, borrowed). Borrowed amounts are negative lines and are subtracted from net worth.
- Cost basis is one figure per position, entered in USD or EUR and kept in that currency. P/L is shown in the currency being viewed. Totals count only positions that have a cost, and say how many.
- Stale values are visibly marked. An unpriced token is a failure, not a zero.
- Money is never handled as JS floats (NUMERIC, decimal strings).
- Stack is fixed: React 19, Vite, MUI, React Router, Recharts (client); Fastify 5, native `pg`, PostgreSQL 16 (server); pnpm workspaces.
- Out of scope: backfilling history, trades, taxes, other chains, NFTs, BTC xpubs, multi-user.
- Language: the UI is currently English. Whether that is binding is undecided.

## Brand Commitments

Name: Wealth Manager (public repo `wealth-manager`; local folder `portfolio`). A logo component and PWA icons exist in the client (`src/components/Logo.tsx`, `public/`). No further identity commitments were stated.

## Evidence on Hand

Real data lives only in the owner's own database; nothing in the repo is demo content. Provider behavior is documented in `docs/providers.md`. There are no testimonials, customers, benchmarks or press, and none should be invented.

## Product Principles

1. **Never lie with a number.** Stale, unpriced and missing values are shown as such, never as a confident zero.
2. **The glance comes first.** The total and what changed must read instantly on a phone; analysis is one step deeper.
3. **Private by default in public.** Hiding amounts is a core path, not a settings afterthought.
4. **Zero daily effort.** The snapshot runs unattended; manual entry is only for what cannot be read, and is quick to maintain.
5. **Self-hostable and honest about it.** Simple deployment, no third-party accounts, read-only credentials, clear README for forks.

## Accessibility & Inclusion

No product-specific standard was stated. Open decisions: whether to hold text and chart colors to WCAG AA, whether the dark-only theme is a permanent choice, and whether a French UI is wanted.
