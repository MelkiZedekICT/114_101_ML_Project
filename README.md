# Stereo

Colab-trained ultrasonic wall-following robot navigation workbench comparing 9 user-trained ML techniques against the Madi & Baba-Ali (2019) Base Paper across 3 autonomous paths (Easy, Medium, Hard).

Built as a 100% static Next.js application (`output: 'export'`) organized into 4 focused tabs (`/techniques`, `/paper`, `/differences`, `/comparison`) with zero backend, zero API routes, zero secrets, and local IndexedDB persistence.

## Prerequisites

- Node.js 22+ and npm 10+

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Quality Checks & Tests

```bash
npm run lint          # ESLint (Next.js core-web-vitals + TypeScript + Prettier)
npm run format:check  # Prettier formatting check
npm run typecheck     # TypeScript strict check (tsc --noEmit)
npm test              # Vitest unit tests (token contrast & utilities)
```

## Production Static Build & E2E Smoke Suite

```bash
npm run build         # Generates static export in ./out/
npm run preview       # Optional: serves ./out/ locally at http://127.0.0.1:4173
npx playwright install chromium   # First time only
npm run test:e2e      # Serves ./out/ and runs Playwright across Home and all 4 workspace tabs
```

## Deploying to Vercel (Free Hobby Tier)

1. Push this repository to GitHub (on `main`, or any branch for preview deploys).
2. Sign in to [Vercel](https://vercel.com) (Hobby plan, personal/non-commercial use) and click **Add New Project** -> **Import Git Repository**.
3. Keep **Framework Preset: Next.js** (Vercel detects `output: 'export'` and serves the generated `out/` directory automatically).
4. Add **no environment variables** (none are used or required).
5. Click **Deploy**.
