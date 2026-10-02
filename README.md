# CyberXTalk MVP

A production-oriented full-stack Next.js application for submitting, classifying, and administratively reviewing cybersecurity incident reports.

## Architecture

- Next.js 16 App Router, React 19, strict TypeScript
- Clean Architecture boundaries: domain, application, infrastructure, composition, and presentation
- PostgreSQL with Prisma 7
- Auth.js credentials authentication with verified email and revocable database-tracked sessions
- Graphile Worker for PostgreSQL-backed background processing
- OpenAI transcription and classification, Brevo email, and Cloudinary direct uploads
- Tailwind CSS semantic design tokens, accessible shadcn-style components, TanStack Query, React Hook Form, and Zod

No mock data or mock API adapter is used.

## Local setup

1. Copy `.env.example` to `.env` and configure PostgreSQL and provider credentials.
2. Install dependencies with `pnpm install`.
3. Generate and migrate the database:

   ```powershell
   pnpm prisma:generate
   pnpm prisma:deploy
   ```

4. Start the application. The development command runs both Next.js and the
   background worker, so queued email and report-processing jobs are handled:

   ```powershell
   pnpm dev
   ```

5. To run the processes separately while debugging, use two terminals:

   ```powershell
   pnpm dev:web
   pnpm worker:dev
   ```

6. To create or promote the first administrator, set `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, and optionally `SEED_ADMIN_NAME`, then run:

   ```powershell
   pnpm prisma:seed
   ```

The seed never contains a hard-coded administrator password.

## Production processes

Deploy two processes against the same PostgreSQL database:

- Web: `pnpm prisma:deploy && pnpm start`
- Worker: `pnpm worker`

Start the worker during initial deployment before enabling registrations or submissions, because API transactions enqueue jobs through Graphile Worker's PostgreSQL function.

Required production secrets are documented in `.env.example`. Use a cryptographically random `AUTH_SECRET` of at least 32 characters. Cloudinary uploads are signed and supporting evidence remains quarantined until a malware-scanning integration marks it available.

## External providers

Replace every `replace_me_*` value before exercising its related workflow:

- **Brevo:** create an API key, verify `BREVO_SENDER_EMAIL`, and optionally
  configure a verified `BREVO_REPLY_TO_EMAIL`. The worker sends verification,
  password-reset, out-of-scope, and clarification emails.
- **OpenAI:** set `OPENAI_API_KEY`. Voice narratives use
  `OPENAI_TRANSCRIPTION_MODEL`; relevance, language normalization,
  translation, category, severity, and urgency use
  `OPENAI_CLASSIFICATION_MODEL`.
- **Cloudinary:** set the cloud name, API key, and API secret. Uploads are
  authenticated and signed into `CLOUDINARY_FOLDER`.

Placeholder secrets beginning with `replace_me_` are deliberately treated as
unconfigured, so they cannot accidentally trigger calls with fake credentials.
Provider requests use the shared timeout and retry limits configured by
`PROVIDER_TIMEOUT_MS` and `PROVIDER_MAX_RETRIES`.

## Quality checks

Regression tests cover language handling, processing orchestration, and archive policy. Run:

```powershell
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

The initial SQL migration is committed under `prisma/migrations`.

## Multilingual reporting

Report language is detected automatically for English (en), Yoruba (yo), Hausa (ha),
Igbo (ig), and Nigerian Pidgin (pcm). This is a supported
input policy, not a claim of measured language accuracy. The application interface
also supports these five languages through the shared i18n architecture described below.
Native-speaker evaluation is required before making accuracy claims.

The worker preserves the original submission/audio and transcript. A dedicated
language call detects the language, translates non-English/mixed input, and
prepares English text for classification. Its detected language, model confidence,
normalized text, review flag and reason are saved per processing run. The LANGUAGE
processing stage records provider/model and execution status. English reports
also retain language metadata. Older reports have no language result until a new
processing run is performed; the migration does not invent historical results.

Unsupported, mixed, uncertain, low-confidence (<0.8) or selected/detected-language
mismatches require human review and cannot be automatically rejected as out of
scope. Confidence is the model's estimate, not measured accuracy. Speech recognition
may mishear local languages even when downstream confidence is high; reviewers
should compare the retained audio with the transcript. The language step uses
OPENAI_CLASSIFICATION_MODEL and introduces an additional provider call per report.

## Archival

Administrators can archive CLOSED reports with a reason, and restore ARCHIVED
reports to CLOSED with a reason. The server validates transitions and versions.
Archival retains the closure/resolution dates, original content, evidence, processing
results and history; it adds an archive timestamp and audited status transition.
Archived reports reject classification edits and notes. Restore before reopening.
Reports currently being processed cannot be manually closed or archived.

Both report lists have Current reports / Archive views and pagination. Reporter
queries remain ownership-scoped. Anonymous submissions cannot be privately tracked,
but their archived contents are publicly readable like other archived reports.
Archival does not delete media, anonymize content, or provide a backup. There is no
automatic expiry or purge: retention requirements must be agreed separately.

Deploy the additive migration before running the updated web and worker:
pnpm prisma:deploy
pnpm prisma:generate

The migration adds the ARCHIVED enum value, archive timestamp, declared language,
and nullable processing metadata. Back up the target database before deployment.


## Application interface languages

`src/i18n` owns the locale configuration, translation catalogues, server loader,
client provider, language-switch action, error mapping, and enum labels. English,
Yoruba, Hausa, Igbo, and Nigerian Pidgin are available from the public header,
authentication pages, and desktop/mobile signed-in navigation.

The validated `cxt_locale` preference cookie lasts one year and applies to `/`.
The server reads it on every request; React request caching avoids duplicate reads.
Only the selected catalogue is passed to the client provider. Changing language
sets the cookie in a Server Action and revalidates the root layout, updating both
Server Components and Client Components while preserving mounted form state.
Routes and authentication callbacks retain their existing URLs. Missing or invalid
preferences default to English. This choice makes public pages request-rendered;
per-language indexable URLs would need a separate routing/SEO change.

The preference cookie is intentionally readable by the minimal fatal-error screen
so recovery instructions remain localized even if the root provider fails. It
contains only a validated language code; it is not an authentication credential.
Production uses Secure and SameSite=Lax. Clearing browser cookies resets the
preference; it is not an account setting synchronized across devices.

Interface language and declared report language are independent. Switching the
interface never translates or overwrites evidence, narratives, filenames, account
names, reviewer notes, or persisted AI results. Browser/OS-owned dialogs and audio
controls follow the user's browser/OS language. Transactional emails still use the
existing English templates; email localization is a separate notification concern.

Use `await getTranslations()` in Server Components and `useTranslations()` in
Client Components. Catalogue keys are English source messages; use named parameters
for variable text, `enumLabel` for machine codes, and locale-aware `Intl` formatting
for dates and numbers. Do not translate user content or mutate the DOM to replace
text. Client API errors are mapped at the presentation boundary, keeping transport
and business rules language-independent. Unknown error codes get a localized safe
fallback. Native-speaker review is still needed, especially for consent, security,
and incident terminology; complete catalogue coverage does not establish linguistic
accuracy. Nigerian Pidgin date formatting may use the runtime's English fallback.

Run `pnpm test` to check catalogue parity, interpolation parameters, translation-call
coverage, locale validation, and the existing reporting/archive regressions. New UI
messages must be added to every catalogue. Keep the three recovery messages in
`fatal-messages.ts` synchronized with the full catalogues.


## Public archive

`/archive` and `/archive/[reportId]` are public, paginated, and linked from desktop,
mobile, and footer navigation. Every report currently in ARCHIVED status is public,
including existing archived reports; there is no separate publication approval.
The public projection includes submitted narrative, latest transcript/translation,
classification, available evidence, clarification responses, and status history.
It excludes account details, draft text, internal notes, storage credentials, and
internal processing/audit identifiers. Original report content is not automatically
redacted, so names or other personal details embedded in narratives, filenames,
audio, images, or history remain visible. Interface translation does not rewrite
these original records.

The dedicated public evidence route checks both report ownership of the evidence
and current ARCHIVED status on every request, then proxies authenticated storage
without exposing its signed URL. Responses use no-store and support audio ranges.
Restoration removes future public access to the detail and media routes; it cannot
recall copies already downloaded or recorded. Admin confirmation, reporting-form
notice, and the safety page explain publication. No database migration is needed.

`tests/public-archive.test.ts` covers archive-only selection, private-field exclusion,
attachment/report association, pagination bounds, and access after restoration.
