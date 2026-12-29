# MASTER PRD — Creative & Digital Growth Agency

**Version:** 1.0 | **Status:** Draft for founder approval | **Date:** 22 December 2026  
**Owner:** Product Manager (product), Creative Lead (brand), Engineering Lead (technical)  
**Scope:** Public marketing website and lead generation MVP. This document is both product specification and working contract for AI coding agents.

## 1. PROJECT IDENTITY

- Brand name, domain, legal entity, official contact: TBD — do not invent or publish placeholders.
- Purpose: generate qualified inquiries by demonstrating the agency's integrated strategy, creative and engineering capabilities.
- Positioning: Creative & Digital Growth Agency — mengubah perhatian audiens menjadi peluang penjualan yang terukur.
- Audience: Indonesian business owners, marketing managers and decision makers, initially Kalimantan Selatan; national remote market later. Initial verticals: property/automotive, clinics, F&B multi-branch, education/B2B. Confirm one priority vertical before publishing dedicated industry pages.
- Platform: responsive public web, static-first with one server-side lead endpoint. Indonesian primary language (`id-ID`); English localization under `/en`, switched from the navbar.
- References: BASIC/DEPT (editorial), Clay (case studies), Linear (system consistency), Locomotive (motion). Inspiration only; no copied assets or layout.
- Stack: Astro, strict TypeScript, Tailwind CSS, Astro Content Collections/MDX, React islands only where justified, GSAP optional, Cloudflare Workers static assets + Astro Cloudflare adapter, GitHub Actions, Supabase Postgres for leads, Resend for notification, Cloudflare Turnstile for abuse protection. GA4/Clarity conditional on consent and approval.
- No public authentication, client portal, billing, custom CRM or n8n in MVP.

### Decision register

| ID | Decision pending | Owner | Gate |
|---|---|---|---|
| D01 | Brand name, logo, domain, legal identity | Founders | Public launch |
| D02 | Priority niche, approved positioning and actual scope/prices | PM | Content approval |
| D03 | Team bios, image rights, permission for portfolios | Creative | Public launch |
| D04 | Official WhatsApp, inbox, lead responder, SLA | PM | Lead integration |
| D05 | Privacy notice, retention, analytics consent and vendor review | Founders | Public launch |
| D06 | Cloudflare/Supabase/Resend accounts, budgets, region and quotas | Engineering | Deployment |

Unconfirmed items do not prevent building a local foundation; they do block publishing dependent claims. All targets and prices below are proposals, not verified market data.

## 2. YOUR ROLE & RESPONSIBILITIES

Act as Principal Software Architect, Senior Full-stack Engineer, Frontend/Backend Engineer, Database Architect, DevSecOps, Security Engineer, UI/UX Engineer, QA and Technical Writer. PM approves scope and copy; Creative approves visual system; Engineering owns implementation and release. No role may bypass the approval gate or invent missing business evidence. Optimize maintainability, accessibility, security, performance, type safety, testability and reusability over code volume.

## 3. CORE DEVELOPMENT PRINCIPLES

Architecture first, static-first, progressive enhancement, KISS, DRY, separation of concerns, least privilege, explicit dependency boundaries. Prefer Astro components and HTML over React for static content. No microservices, monorepo or abstraction layer without actual need. Every applicable interaction must cover loading, success, failure, empty and disabled states. Never add a spinner to a static page merely to satisfy a checklist. Configuration belongs in typed config, secrets in environment bindings. Real content only in production; demo content clearly labeled in development.

## 4. PHASE 1 — REQUIREMENT DISCOVERY

### 4.1 Problem and outcomes

Prospects need to understand what the agency does, trust its team, understand how it differs from content-only vendors and contact it with minimal friction. Founders need a repeatable acquisition channel, measurable lead funnel and reusable web starter kit.

| Metric | Proposed initial target / measurement |
|---|---|
| Qualified leads | 5/month after baseline; PM confirms fit, need and ability to buy |
| Inquiry conversion | 2% of eligible measured sessions after baseline; not a guarantee |
| Response SLA | Within 1 business day (owner must approve) |
| Lead capture reliability | Every accepted request stored once; notification errors surfaced to operator |
| Performance | p75 LCP <= 2.5s, INP <= 200ms, CLS <= 0.1 when field sample sufficient |

Review weekly; measure actual baseline in first 30 days. Clicks on WhatsApp are intent signals, not confirmed leads or sales. No attribution claim without evidence.

### 4.2 Personas and journeys

- Owner: discovers agency from social/referral → homepage → service → consult via form/WhatsApp.
- Marketing manager: searches for growth partner → industry/service → evidence/case study → inquiry.
- PM/operator: receives notification → reviews secured lead record → qualifies → responds manually → records outcome.
- Creative editor: drafts content → Git review via Engineering in MVP → approved publish; no CMS dashboard yet.

### 4.3 Sitemap and priorities

| Route | Priority | Purpose / requirements |
|---|---|---|
| `/` | Must | Hero, value proposition, services, process, real evidence, CTA |
| `/tentang` | Must | Team, roles, values and approved bios |
| `/layanan` | Must | Strategy, creative/social, website/automation and integrated growth |
| `/layanan/[slug]` | Must | Problem, deliverables, boundaries, process, CTA |
| `/kontak` | Must | Lead form, WhatsApp, privacy link, response expectation |
| `/privasi` | Must | Actual collection, purposes, vendors, retention, rights/contact |
| `/404` (404 response) | Must | Recovery links, no index |
| `/portofolio`, `/portofolio/[slug]` | Should | Only approved case studies; hide navigation if none |
| `/insight`, `/insight/[slug]` | Should | Original useful articles; no empty indexed archive |
| `/industri/[slug]` | Could | Validated vertical pages, not thin duplicate SEO pages |
| `/paket` | Could | Approved scope and price ranges; no invented pricing |
| `/api/leads` | Must | POST only; server-side validation, abuse prevention, durable record |
| `/robots.txt`, `/sitemap.xml` | Must | Public canonical URLs, exclude drafts/API/staging |

Future: calculator, booking, Sanity CMS, n8n, Next.js client portal, CRM, approval workflows and billing. Not acceptance requirements for MVP.

### 4.4 Functional requirements and acceptance criteria

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR01 | Navigation | Keyboard operable, current route indicated, mobile menu dismissible, no dead links |
| FR02 | Homepage | Approved headline, integrated services and clear consultation CTA visible above fold on mobile; no false logos or metrics |
| FR03 | Services | Each published page explains problem, deliverables, exclusions and CTA; unknown slugs return 404 |
| FR04 | Team | All biographies and portraits approved; no invented titles/experience |
| FR05 | Lead form | Required fields validated client and server; clear consent and errors; success only after durable insert |
| FR06 | WhatsApp | Configured official number and URL encoded generic message; missing config blocks release; never put personal form data in URL |
| FR07 | Content | Typed schemas, draft exclusion, unique slugs, preview review, missing required metadata fails build |
| FR08 | Portfolio | Challenge, approach, deliverables, measured results with period/source if available; individual prior experience clearly attributed; concept work labeled |
| FR09 | SEO | Unique title/description, canonical, social image, sitemap, semantic headings, valid factual structured data |
| FR10 | Analytics | Approved events fire once per meaningful action, no PII, optional trackers disabled until applicable consent |
| FR11 | Privacy | Accessible notice linked near submit and footer; optional marketing opt-in separate and unchecked if added later |
| FR12 | Operator notification | Accepted lead stored even when email fails; failure visible and manual retry documented |
| FR13 | Accessibility | Core journeys keyboard usable, visible focus, labeled controls and meaningful errors; reduced-motion support |

### 4.5 Content and sales requirements

Proposed hero: “Strategi, kreativitas, dan teknologi untuk bisnis yang ingin bertumbuh.” Primary CTA: “Konsultasikan Bisnis Anda”; secondary CTA: “Jelajahi Layanan”. Explain discover → strategize → create → launch → optimize. Proposed service packages from strategy discussion: Foundation Rp5–7 juta, Growth Engine Rp10–15 juta, Scale & Technology Rp20 juta+ per month; setup Rp2–5 juta. Keep private until founders confirm deliverables, exclusions, production costs, advertising and tax treatment. Never promise guaranteed revenue or ROI. No fabricated testimonials, badges, client logos or conversion numbers. If no agency case study, use authorized founder work with clear attribution or labeled concept studies.

## 5. PHASE 2 — TECHNOLOGY STACK & ADR

| ADR | Choice | Rationale / tradeoff / alternative |
|---|---|---|
| ADR01 | Astro static-first | Content/SEO and minimal JS; dynamic features need server routes; Next.js preferred if app-first |
| ADR02 | TypeScript strict + Tailwind | Consistency and safety; enforce tokens; plain CSS alternative |
| ADR03 | Astro components + optional React | Hydrate only necessary islands; avoid duplicate runtime; native JS first |
| ADR04 | MDX/content collections | Versioned content, no SaaS dependency; nontechnical editing requires Git support; Sanity later |
| ADR05 | Cloudflare Workers | Static delivery and server API in one project; verify adapter/runtime constraints; Pages or other host alternatives if needed |
| ADR06 | Supabase PostgreSQL | Durable lead records, SQL migrations/RLS; external dependency and quota risk; D1 alternative if team prefers single vendor |
| ADR07 | Resend | Transactional internal email; domain verification and provider failures; SMTP alternative |
| ADR08 | Turnstile | Abuse mitigation with server verification; rate limit also required; honeypot alone insufficient |
| ADR09 | GSAP optional | Premium motion only when needed; CSS first; honor reduced motion |
| ADR10 | pnpm + GitHub Actions | Reproducible build and review; lock versions; npm alternative |

### Compatibility gate

Use current stable compatible versions, not guessed version numbers. Before scaffolding, verify official docs and record exact Node LTS, pnpm, Astro, adapter, Tailwind integration, TypeScript, React integration (if used), Wrangler and test runner versions in `docs/adr/`. Verify Astro adapter supports on-demand endpoint with prerendered routes; test Worker runtime (not only Node); check compatibility flags, secret bindings and native module limitations. Commit lockfile and pin CI toolchain. Official references: https://docs.astro.build/ ; https://developers.cloudflare.com/workers/ ; https://tailwindcss.com/docs ; https://supabase.com/docs ; https://resend.com/docs ; https://developers.cloudflare.com/turnstile/ . Exact versions and account capabilities are NOT VERIFIED in this PRD.

## 6. PHASE 3 — SYSTEM ARCHITECTURE

Single Astro repo, static marketing pages + on-demand server endpoint. No custom authentication or public data read API. Use provider dashboard with MFA and role-restricted access for internal lead handling. Static content and lead database are separate.

```mermaid
flowchart TD
  V[Visitor] --> W[Cloudflare Workers and static assets]
  W --> P[Prerendered Astro pages]
  W --> A[POST /api/leads]
  A --> T[Turnstile verification and rate limit]
  T --> S[Lead submission service]
  S --> D[(Supabase Postgres)]
  S --> E[Resend notification]
  E --> O[Authorized operator inbox]
  O --> D
  G[Git reviewed content] --> B[CI build]
  B --> W
```

Flow: form → same-origin POST → request limit/origin/schema → bot verification → idempotent database insert → notification attempt → response. Retrying an accepted request must not create a second lead. Notification failure must not delete lead or misreport capture. Operator reconciliation and retry via documented secured procedure; no public retry endpoint. Use a bounded provider timeout and verify actual execution in Worker runtime.

Dependencies: pages → components/features; API → application service → repository/integration adapters; validation and types are framework-light. Repository and provider secrets never imported by client modules. No dependency on database from static page rendering. Authentication/authorization diagram for MVP: operator → provider MFA/login → restricted project access → lead data; anonymous visitor → public pages/submit only; no anonymous SELECT/UPDATE/DELETE. No custom auth flow required.

## 7. PHASE 4 — DIRECTORY & FILE STRUCTURE

```text
agency-web/
  public/                 # robots/static assets as appropriate
  src/
    assets/               # optimized images, local fonts if licensed
    components/{ui,layout,sections}/
    features/leads/       # schema, form, application service
    content/{services,case-studies,insights}/
    content.config.ts
    config/site.ts        # approved public brand/contact configuration
    layouts/{BaseLayout,ContentLayout}.astro
    lib/                  # analytics, SEO, shared utilities
    server/               # repository, Turnstile, mail, runtime env
    pages/
      index.astro
      tentang.astro
      layanan/index.astro
      layanan/[slug].astro
      kontak.astro
      privasi.astro
      404.astro
      api/leads.ts
    styles/global.css
  supabase/migrations/
  tests/{unit,integration,e2e}/
  docs/adr/
  .github/workflows/ci.yml
  .env.example
  .gitignore
  astro.config.mjs
  wrangler.jsonc
  package.json
  pnpm-lock.yaml
  tsconfig.json
  README.md
  MASTER_PRD.md
```

Create optional directories/routes only when implemented. PascalCase components, kebab-case public slugs, camelCase TypeScript, snake_case SQL. Keep secrets/server helpers out of browser bundles. Centralize business configuration, never duplicate CTA details across pages.

## 8. PHASE 5 — DATABASE & API ARCHITECTURE

Single table MVP; no speculative tenants/users. ERD: one `leads` entity, no foreign keys required. Proposed schema (SQL migration reviewed before execution):

| Column | Type / constraints |
|---|---|
| id | uuid primary key default generated |
| submission_id | uuid unique not null, generated per logical form submission |
| name | text not null, 2–100 chars |
| business_name | text nullable, max 150 |
| email | text nullable, max 254 |
| phone | text nullable, normalized E.164 where feasible |
| service_interest | text nullable, allowlisted slug |
| budget_range | text nullable, approved allowlisted bands |
| message | text not null, 10–1500 chars |
| privacy_ack_at | timestamptz not null, server time |
| privacy_version | text not null |
| source_path, utm_source, utm_medium, utm_campaign | bounded nullable text; allowlisted source path; no arbitrary full URL |
| status | text not null default 'new', check new/contacted/qualified/closed/spam |
| notification_status | text not null default 'pending', check pending/sent/failed |
| notification_attempts | integer not null default 0, check >= 0 |
| created_at, updated_at | timestamptz not null default now(); update trigger |

Require at least one valid email or phone, enforce bounded fields and enum checks in server and DB where applicable. No raw IP, tracking cookie ID, sensitive medical data or unnecessary demographics. Index `(status, created_at)` and `(notification_status, created_at)`; unique index on submission_id. Avoid redundant indexes. Enable RLS; revoke anon/authenticated table access; no browser policies granting lead data. Backend secret is server-only; prefer dedicated least-privilege role where feasible, otherwise narrowly scope server code using provider service role (which bypasses RLS). Test using anonymous credentials. No production data in test fixtures. Proposed retention: delete unconverted leads after 180 days unless documented lawful need; founders approve privacy policy and actual deletion schedule, including backup lifecycle.

### API contract

`POST /api/leads`, JSON only (max 8 KiB), same origin. Example (synthetic):

```json
{"submissionId":"550e8400-e29b-41d4-a716-446655440000","name":"Contoh Pengguna","businessName":"Contoh Bisnis","email":"user@example.com","phone":null,"serviceInterest":"website-development","budgetRange":null,"message":"Saya ingin konsultasi website bisnis.","privacyAcknowledged":true,"turnstileToken":"<runtime-token>"}
```

- 201 `{ "ok": true, "requestId": "..." }` after durable insert.
- 200 for verified retry of same logical submission; conflicting payload under same ID returns 409. Verify challenge/rate-limit on retries; if challenge expired, obtain new token. Compare normalized submission fields, not challenge token.
- 400 malformed JSON, 403 origin/bot failure, 405 unsupported method, 409 conflicting ID, 413 payload too large, 415 media type, 422 field validation, 429 abuse limit with Retry-After when available, 503 persistence/provider verification unavailable. Errors: `{ "ok": false, "code": "...", "requestId": "...", "fieldErrors": {} }`; never echo sensitive input.
- Rate limit initial proposal 5 submissions/10 min per short-lived privacy-preserving IP key; use verified platform mechanism or durable backend, never in-memory counter as sole protection. Avoid penalizing legitimate shared networks; tune from observed abuse.
- Email failure after insert is not a capture failure. Persist notification status; if status update fails, alert via sanitized logs and reconcile. Do not send duplicate mail on ordinary retry; use provider idempotency where supported.
- No attachments or public GET endpoint. Keep contact details out of analytics and logs. Email notification preferably contains lead ID and secure operator dashboard reference rather than full PII.

## 9. PHASE 6 — APPLICATION SECURITY

| Threat | Required mitigation / verification |
|---|---|
| Spam/bot flooding | Turnstile server verification, rate limit, bounded body and timeout; test invalid/expired tokens |
| XSS/injection | Schema validation, contextual output escaping, parameterized DB API, trusted MDX only; test payloads |
| Secret leak | Server bindings, secret scan, no public env secrets, inspect built JS |
| Lead disclosure | RLS + revoked grants, MFA, limited provider roles, no public read route, sanitized logs |
| Cross-origin abuse | Same-origin policy, verify Origin, no wildcard CORS, no cookie auth in MVP |
| Supply-chain | Lockfile, audit and dependency review; patch before launch |
| False success/data loss | Durable insert first, idempotency, reconciliation, backup restore exercise |
| Tracking/privacy | Data minimization, consent gate where applicable, privacy notice, no PII events |

HTTPS, CSP tailored to actual allowed origins (test in report-only before enforcement), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, frame-ancestors policy, appropriate Permissions-Policy and HSTS after domain verification. Keep staging separate and access-controlled; no debug stacks. OWASP reference https://owasp.org/www-project-top-ten/ . Review Indonesian personal-data obligations with qualified counsel; do not claim legal compliance without review. Custom login/password/RBAC/tenant isolation are future portal requirements, not MVP implementation.

## 10. PHASE 7 — UI/UX ENGINEERING

Visual direction: Premium Creative × Modern Tech, editorial layouts, bold typography, restrained bento sections. Provisional light palette: background #F7F8F5, surface #FFFFFF, text #111827, muted #475569, primary #2454D1, dark #101827, accent #C7F36B (dark text on accent). Final tokens subject to Creative approval and contrast tests. Font: Manrope or Geist with licensed local files and system fallback. Type scale 14/16/18/24/32/48/64px, fluid headings via clamp; spacing 4/8/12/16/24/32/48/64/96; radius 8/16/24; breakpoints 640/768/1024/1280; max content 1200px; shadows subtle. WCAG 2.2 AA target. Test 320, 375, 768, 1024, 1440px and zoom 200%; no horizontal overflow. Touch targets preferably 44px. Accessible labels, focus, skip link, landmarks, contrast and reduced motion. No scroll hijacking, autoplay audio, custom cursor required to navigate, or animation-blocked CTA.

Homepage sequence: navigation → hero with CTA → proof/experience (only real) → three disciplines → services → approved work (optional) → process → FAQ → CTA → footer. Mobile menu, service cards, case-study cards, CTA, form controls, status alert, accordion, footer are reusable components. No broken placeholder content; omit unavailable sections. Use image dimensions, responsive sources, AVIF/WebP where supported, lazy load below fold; do not lazy load critical hero image. Form errors associated with fields, focus error summary, preserve inputs on recoverable failure, prevent duplicate submits, accessible live status. WhatsApp links accessible without tracking script. Avoid dark patterns.

## 11. PHASE 8 — CODING STANDARDS

Strict TypeScript, Astro check, ESLint and Prettier (Astro plugin/config compatible with selected versions), no unjustified any, no blanket ignores, no unused code. Prefer native HTML forms with progressive enhancement; if JS required for anti-bot flow, clearly explain fallback contact option. Centralized typed error mapping; log request ID, status, latency and non-sensitive error category only. Validate runtime config, fail closed on missing production secrets. Lock dependencies, review licenses, no unrelated refactors. Git branches and PRs with acceptance criteria and screenshots for UI changes.

## 12. PHASE 9 — TESTING & QUALITY ASSURANCE

Vitest for pure validation/services, integration tests for DB constraints/RLS and provider adapters using isolated staging/test doubles, Playwright for real browser flows, axe for automated accessibility plus manual checks. Test doubles never presented as production integration evidence.

| Test ID | Scenario | Expected |
|---|---|---|
| T01 | All published routes, links, 404 | Correct status and no broken links |
| T02 | Mobile menu and keyboard navigation | Operable, focus visible, no traps |
| T03 | Valid lead | One durable row and success UI |
| T04 | Missing contact, invalid/oversized data | 422/413; no insert |
| T05 | Invalid bot token or cross origin | Rejected; no insert |
| T06 | Duplicate/concurrent submit | One row; conflicting payload rejected |
| T07 | DB unavailable | No false success, recoverable UI |
| T08 | Email unavailable | Row remains; failed/pending status and operator recovery |
| T09 | Anonymous DB read/update/delete | Denied |
| T10 | XSS/SQL injection strings, secret scan | No execution or exposure |
| T11 | Draft content and metadata | Not published or indexed |
| T12 | Analytics with consent denied/granted | No optional tags before consent; no PII/duplicate events |
| T13 | Responsive and reduced motion | No overflow, no blocked interactions |
| T14 | Rate limit | 429 after configured threshold |
| T15 | Real staging smoke and restore | Actual provider integration and recovery demonstrated |

All current test statuses NOT VERIFIED. CI must run relevant checks and preserve reports. Manual QA for Safari/mobile, form failure states, real content and screen-reader flow. No launch with unresolved critical/high security findings or broken core journey.

## 13. PHASE 10 — PERFORMANCE & SCALABILITY

Targets (proposed): mobile Lighthouse performance >=90, accessibility >=95, SEO >=95 on core pages using documented repeatable lab profile; median of 3 runs. Initial compressed JS budget <=100 KiB on core marketing routes excluding explicitly approved consent-gated vendor scripts (also measure total page); initial transfer <=800 KiB on homepage target. Field Core Web Vitals targets per section 4, not claim until sufficient data. Use static CDN cache for assets, no-store for lead responses, optimize fonts and images, no global React/GSAP bundles. Use Cloudflare observability for API latency/errors, synthetic smoke check, and monitor quotas. Proposed API p95 <=2s under 10 concurrent valid requests in staging using documented test configuration; provider delays measured separately. Scale based on demand, not speculative infrastructure.

## 14. PHASE 11 — DEVOPS & DEPLOYMENT

Environments: local, access-restricted staging, production, separate Supabase projects/secrets and email testing destinations. GitHub PR checks → staging deploy → smoke/approval → production release. Use locked install, format/lint, Astro check, unit, integration, build, secret/dependency scan and E2E. Review migration separately, backup before schema changes; additive migrations preferred. Deploy verified commit, smoke test HTTPS, canonical, form, notification and monitoring. Roll back Worker to previous compatible release; DB rollback requires explicit migration/recovery plan, never automatically destructive.

`.env.example` documents names only: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (or approved restricted credential), `RESEND_API_KEY`, `LEAD_NOTIFICATION_EMAIL`, `LEAD_FROM_EMAIL`, `TURNSTILE_SECRET_KEY`, `PUBLIC_TURNSTILE_SITE_KEY`, `PUBLIC_SITE_URL`, optional approved `PUBLIC_GA_MEASUREMENT_ID`, `PUBLIC_CLARITY_ID`. Exact binding access depends on verified adapter/runtime. Only public values in PUBLIC_ variables. Use Worker secrets in deployed environments, never commit .env. Verify email domain SPF/DKIM and deliverability; use official agency-owned accounts with MFA. Backups: proposed daily encrypted lead backup or provider equivalent, restricted access, RPO 24h/RTO 4h target; verify actual plan capability and restore before claiming. Budget alerts and quota monitoring; free tier not an availability guarantee.

## 15. PHASE 12 — DOCUMENTATION

Maintain actual implementation docs: README (setup/scripts), ARCHITECTURE (diagram/boundaries/ADR), DATABASE (schema/migrations/grants/retention), API (contract/errors), SECURITY (threat model/secrets/reporting), DEPLOYMENT (environments/rollback/restore), DEVELOPMENT (Git/testing), CONTENT_GUIDE (schema and editorial approval), RUNBOOK (lead reconciliation, notification retry, incident contacts), CHANGELOG. Do not mark planned features implemented. Maintain requirement-to-test traceability using IDs.

## 16. PHASE 13 — IMPLEMENTATION WORKFLOW

| Stage | Deliverable | Exit gate |
|---|---|---|
| 0 Discovery | Confirm scope, missing decisions, official docs/versions | PM + Engineering approval |
| 1 Foundation | Repo, adapter, CI, config, design tokens, preview | Typecheck/build and Worker smoke pass |
| 2 Marketing | Homepage, services, about, contact UI, privacy draft | Creative review, responsive/keyboard tests |
| 3 Lead integration | Migration, API, Turnstile, email, operator workflow | Staging T03–T10/T14 pass |
| 4 Content/SEO | Approved copy/assets, metadata, sitemap, optional cases | PM/Creative signoff, no fabricated evidence |
| 5 Hardening | Security, accessibility, performance, consent | QA evidence and fixes |
| 6 Release | Production deployment and recovery drill | Founder approval, smoke and monitoring |
| 7 Handover | Docs, ownership/access, backlog, starter kit decision | Acceptance signed; limitations recorded |

Indicative 1–2 week MVP engineering window only if content/access ready; not a commitment. Defer optional features if blockers arise. After launch review actual leads and performance before funding CMS/portal.

## 17. AI CODING AGENT WORKING RULES

Read repository and this PRD before changing files. If existing code, inspect actual state and preserve working features. Start with plan and ADR, list assumptions, ask only essential blocking questions, wait for approval before major implementation. Work in small reviewable diffs. Do not change stack/scope, delete data, deploy production, purchase services, commit credentials or make irreversible changes without authorization. Verify official docs before using changing APIs. After each task run relevant tests and report exact commands/results, changed files, deviations and next step. Never claim tests/deployments performed when not run. Maintain `MASTER_PRD.md` and decision log through approved changes only.

## 18. ANTI-SLOP ENGINEERING RULES

No fake buttons, fake forms, mock integrations labeled active, fake client logos/results, lorem ipsum production, arbitrary dashboard, excessive JS/motion, huge components, blanket lint disable, swallowed exceptions, hardcoded secrets/permissions, unnecessary dependencies or duplicated logic. Never remove security to fix a test. Never use frontend filters as access control. Resolve root causes. No speculative SaaS/monorepo. Every feature must map to a requirement or approved change.

## 19. DEFINITION OF DONE

Use PASS / FAIL / NOT VERIFIED with evidence, commit and date. All Must requirements implemented and verified; Should/Could may be deferred explicitly. Real approved content/contact/privacy, responsive and accessible core flows, no broken links, durable lead capture and operator recovery, RLS and abuse controls tested, no secret exposure, CI green, performance evaluated, production smoke, documented backup/restore and rollback, ownership transfer and monitoring. No launch until D01–D06 resolved and founders approve. Current status: NOT VERIFIED for all implementation checks (specification only).

## 20. FINAL DELIVERABLES

Working website; repository and lockfile; approved content/design tokens; lead schema/migrations and access tests; API and architecture docs; env example; automated test suite; CI/CD and deployment config; operational runbook; backup/recovery plan; accessibility/performance/security evidence; known limitations and technical debt; launch checklist; ownership/access handover; prioritized future backlog. Reusable components may be extracted into a starter kit after actual reuse is demonstrated and IP ownership agreed.

## 21. FIRST ACTION — START HERE

Do not immediately generate the entire app. First return: (1) brief understanding and MVP/non-MVP boundary; (2) decision register and blockers; (3) verified compatible package versions and ADRs; (4) planned directory and data flow; (5) ordered task breakdown with acceptance tests; (6) first small implementation batch and approval request. If brand details missing, use clearly marked local-only config and continue planning, never publish false information. After approval implement foundation, then proceed stage by stage with evidence.

**Final principle:** Build a conversion-oriented, accessible, fast, secure and maintainable agency website. The objective is qualified business inquiries, not maximum code, maximum animation or maximum features.
