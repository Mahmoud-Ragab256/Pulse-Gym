# Pulse-Gym

PULSE GYM is an Arabic, right-to-left gym website, member portal and reception application for a fictional Cairo branch. The web app uses Next.js App Router, Redux Toolkit and RTK Query. The NestJS API stores sessions and gym records in PostgreSQL through Prisma.

## Run locally

Use Node.js 24 LTS and npm. Run commands from the repository root. On Windows, use `npm.cmd` if PowerShell blocks npm scripts.

```sh
npm ci
npm run setup:env
npm run generate
npm run db
```

Keep the database process running. The bundled development PostgreSQL listens on loopback and stores its cluster in `.data/postgres`. Alternatively set `DATABASE_URL` to an existing UTF-8 PostgreSQL database and skip `npm run db`.

In another terminal:

```sh
npm run migrate
npm run seed
npm run build:api
npm run api
```

In a third terminal:

```sh
npm run web
```

Open [the website](http://localhost:4271), [member registration](http://localhost:4271/register), [the reception scanner](http://localhost:4271/staff/check-in), or [Swagger](http://localhost:4101/api/docs). Generated development administrator and receptionist credentials live in the untracked root `.env`. Configure these before the initial seed. Register a separate member account to try both sides of the workflow. Seeding again adds upcoming example classes and preserves existing membership and payment records.

## Workflows

- A member requests a plan. Reception confirms payment and activates it. The card shows its QR, number, dates and any visit balance.
- Reception scans a card or looks up a membership number, checks the result and confirms attendance. The first check-in per Cairo calendar day deducts one visit on a visit-based plan. Admin corrections preserve the original attendance and restore the deduction once.
- Staff can renew membership periods and review receipts and attendance. Administrators can freeze memberships, replace QR credentials, reverse payments and manage public content. Reports include date-range attendance exports and payment totals.
- Active members can book available classes, save exercises, build workout plans and record completed sessions. In-progress workouts and rest deadlines survive a browser refresh.
- The seeded exercise library contains 12 local demonstration videos with original footage. Individual sources, creator credits and license evidence are in [the manifest](apps/api/prisma/media.json) and [asset credits](ASSETS.md).

## Media, camera and deployment

Local uploads use `MEDIA_DIR` (default `.data/media`). Mount persistent storage there and back up both the database and uploaded media. The API serves byte ranges. To use S3-compatible storage, configure `MEDIA_BUCKET`, `AWS_REGION`, AWS credentials, `MEDIA_BASE_URL` and optionally `S3_ENDPOINT`. Provide a readable HTTPS media origin with GET, HEAD, byte ranges, correct content types and CORS for the web origin. Keep write credentials on the API server. Preserve `QR_KEY` across restarts and deployments.

Set `WEB_ORIGIN` to the exact public web origin for browser writes. Use HTTPS for deployment and camera access. Localhost supports development scanning. On a phone, a plain HTTP LAN address cannot request camera access. Fullscreen and volume behavior depend on browser and operating-system media controls.

```sh
npm run build:api
npm run build:web
npm run api
# In another terminal
npm start
```

The default Next.js proxy forwards `/api` to the loopback API on port 4101. Use `API_INTERNAL_URL` for a separate API host when building the web app. Supply the production PostgreSQL connection and run migrations before starting the API.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run test:browser
```

API checks migrate and remove a randomly named test schema in the configured database. Use a development database with schema creation privileges. Browser checks use installed Chrome and the running preview. Set `CHECK_UI=1` when running `npm test` to exercise registration, reception activation, QR scanning between isolated browser sessions, attendance, workout refresh, completion and logout. The camera test supplies a real QR image through a simulated camera stream. Desktop and mobile-viewport screenshots are saved under `.data/checks`.

Physical phone-camera optics, iOS-native playback UI and live production object storage require verification on the deployment hardware and service.

