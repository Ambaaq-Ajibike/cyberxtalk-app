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

Automated feature tests are intentionally deferred for this MVP. The required checks are:

```powershell
pnpm typecheck
pnpm lint
pnpm build
```

The initial SQL migration is committed under `prisma/migrations`.
