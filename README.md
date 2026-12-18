# TREN — your pace, your progress

A small fitness workspace for adults: body measurements, progress charts, nutrition estimates, and a coach chat. The interface is in Russian. The application uses Express, SQLite, and browser JavaScript modules; there is no frontend build step.

![TREN dashboard](docs/images/dashboard.png)

The screenshot shows explicitly labelled **synthetic demo data**, not a real person's measurements or measured training results.

## Run the demo

Install [Node.js 24 LTS](https://nodejs.org/en/download) (`.nvmrc` selects 24), then:

```bash
cd backend
npm ci --ignore-scripts
npm run demo
```

Open **http://127.0.0.1:5000** and choose **«Посмотреть демо»**. No account, API key, system package installation, or database setup is needed.

Demo mode creates 18 synthetic measurements in an **in-memory database**, disables external AI calls, and uses an ephemeral session secret. It never opens `data/tren.db`. Changes disappear on restart. After dependencies are installed, the demo does not need internet access: styles, icons, and Chart.js are served locally.

## Run with persistent accounts

From `backend`, create `.env` from `.env.example` if you do not already have one. Keep an existing `.env` unchanged when upgrading.

```bash
cp .env.example .env
```

Set `JWT_SECRET` to a private random value of at least 32 characters. For example, generate it locally with `openssl rand -hex 32`, then put the result in `.env`. Never commit it.

```bash
npm start
# Development with restart on changes:
npm run dev
```

The server validates configuration before opening SQLite and listens on loopback by default. Accounts and measurements persist in `backend/data/tren.db`, which is ignored by Git. Opening an older TREN database adds missing profile columns and a chat table transactionally, preserving existing records and timestamps. Existing users may need to sign in again after the update.

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `JWT_SECRET` | Required outside demo | Signs seven-day HS256 sessions; placeholder values are rejected |
| `HOST` | `127.0.0.1` | Listening interface |
| `PORT` | `5000` | HTTP port |
| `DATABASE_PATH` | `data/tren.db` | Path relative to `backend`, an absolute path, or `:memory:` |
| `TRUST_PROXY` | Unset | Set to `loopback` only for a reverse proxy on the same machine |
| `LLM_API_KEY` | Unset | Enables an external OpenAI-compatible chat-completions service |
| `LLM_API_BASE_URL` | Provider default | Optional HTTP(S) provider endpoint |
| `LLM_API_MODEL` | `gpt-4o-mini` | A model supporting the configured provider's chat-completions API |
| `DEMO_MODE` | Unset | `true` selects the isolated, synthetic, offline demo |

`OPENAI_API_KEY`, `OPENAI_API_BASE_URL`, and `OPENAI_API_MODEL` are supported aliases. `LLM_*` values take precedence. Keys stay on the server. The application does not read credentials from other tools or user home directories.

For an existing database, make a backup before upgrading. Stop the application before copying its SQLite file, so pending WAL writes are checkpointed; a live backup should use a SQLite-aware backup tool.

## What the application does

- **Overview:** current profile values, actual measurement counts, a trend chart, and estimated daily nutrition targets.
- **Progress:** choose an indicator and period, inspect every measurement, add notes, and delete entries. Lists are paginated; a chart states when older records have not yet been loaded.
- **Nutrition:** preview another scenario or explicitly apply parameters to the profile. The calculator and coach use the same calculation module.
- **Coach:** saved conversation history, explicit AI/offline modes, Russian and English reference responses, and a safe fallback when the external service fails.
- **Profile:** editable body parameters, goal, activity level, unsaved-change protection, and clear session-expiry handling.
- **Mobile:** bottom navigation, labelled controls, keyboard-operable dialogs, reduced-motion support, and charts that fit a 360 px viewport.

A new measurement updates the current profile weight and, if supplied, height in the same transaction. Deleting a measurement **does not revert** current profile values. The UI explains both actions.

Calorie cards show **planning targets**, not calories consumed. Workout logging, meal tracking, photo uploads, and a trained proprietary AI model are not implemented.

## Nutrition calculation

[`backend/src/services/nutrition.js`](backend/src/services/nutrition.js) is the single source of calculation logic.

1. Estimate resting energy with the rounded Mifflin–St Jeor formula: `10 × weight_kg + 6.25 × height_cm − 5 × age + coefficient`, where the coefficient is `+5` or `−161`.
2. Multiply by activity: `1.2`, `1.375`, `1.55`, `1.725`, or `1.9`; round to obtain TDEE.
3. Apply the goal: maintenance `0`, cut `−500`, bulk `+500` kcal.
4. Protein is `1.8 / 2.2 / 2.0 g/kg`, and fat is `1.0 / 0.8 / 1.0 g/kg` for maintenance / cut / bulk. Carbohydrates use the remaining calories. Grams are rounded, so macro energy can differ from the target by at most 2 kcal.

The equation comes from [Mifflin et al., 1990](https://pubmed.ncbi.nlm.nih.gov/2305711/). Activity multipliers, goal offsets, and macro ratios are **application heuristics**, not independently validated medical prescriptions. Input limits are product validation rules, not a claim that the equation is validated for every allowed user. Invalid types, unsupported values, and estimates yielding negative carbohydrate targets are rejected.

Example: 80 kg, 180 cm, age 25, male coefficient, moderate activity:

| Goal | Resting energy | TDEE | Target kcal | Protein g | Fat g | Carbs g |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Maintenance | 1805 | 2798 | 2798 | 144 | 80 | 376 |
| Cut | 1805 | 2798 | 2298 | 176 | 64 | 255 |
| Bulk | 1805 | 2798 | 3298 | 160 | 80 | 485 |

## AI and offline mode

With no key, chat responses come from a deterministic local reference module. It does not imitate an unavailable LLM or invent missing profile values. Personal nutrition numbers come from the shared calculator.

With a configured key, the server sends the last 20 saved messages, the new question, relevant profile parameters, and the shared nutrition estimate to the provider. Account email, password hash, and session token are not included in that context. Conversation text can of course contain information the user typed themselves.

Requests have a 10-second provider timeout and no SDK retries. Provider failure switches that response to offline mode and exposes a `fallback` flag. History is partitioned by authenticated user and bounded to 20 messages, or 10 question/answer pairs. There is one active chat request per user within a server process.

The prompt asks the model to use the calculated nutrition values, but model output is not mathematically verified. Tests use an injected provider stub; they do not prove live-provider availability, clinical accuracy, or model quality.

## Validation

```bash
cd backend
npm run check
# Install the browser once:
npx playwright install chromium
npm run test:e2e
# Regenerate documentation screenshots from an isolated synthetic demo:
npm run screenshots
# Optional dependency audit:
npm audit
```

- `npm run check`: ESLint plus Node's test runner, including real HTTP requests and temporary SQLite databases.
- `npm run test:e2e`: Chromium desktop and mobile workflows, real local charts, no external asset requests, registration, profile persistence, measurement CRUD, text escaping, stale requests, retry, session expiry, chat persistence, and account-cache isolation.
- `node test-api.js`: runs the self-contained API suite; a separately running server is not required.

Tests never open the persistent application database or call a paid AI endpoint. The browser suite launches its own in-memory demo server on port `5187`; leave that port free. GitHub Actions runs the checks on Node.js 24 LTS for `main`, `feature`, and pull requests.

## API

Protected routes require `Authorization: Bearer <token>`.

| Method | Route | Authentication |
| --- | --- | --- |
| GET | `/api/health`, `/api/config` | Public |
| POST | `/api/auth/register`, `/api/auth/login` | Public, rate limited |
| POST | `/api/auth/demo` | Demo mode only |
| GET / PUT | `/api/profile` | Required |
| GET / POST | `/api/profile/metrics` | Required |
| DELETE | `/api/profile/metrics/:id` | Required, own entries only |
| POST | `/api/nutrition/calculate` | Required |
| POST | `/api/chat` | Required, rate limited |
| GET / DELETE | `/api/chat/history` | Required, own history only |
| POST | `/api/chat/reset` | Required; compatibility alias for clearing history |
| POST | `/api/recommendations/chat` | Required; compatibility alias for chat |
| POST | `/api/recommendations/generate` | Required; shared nutrition calculation |

Metrics accept `limit` (default 100, maximum 200) and `offset`. Responses include `total` and `has_more`, with stable descending timestamp/ID order. Invalid payloads return `400` with field errors; unsuitable nutrition estimates return `422`; unauthenticated requests return `401`; missing resources return JSON `404`; throttled requests return `429`.

## Structure and defense materials

```text
backend/
  src/app.js                 App factory; initialized database, middleware, routes
  src/server.js              Environment loading, listener, graceful shutdown
  src/database.js            Built-in SQLite, queued transactions, additive migration
  src/validation.js          Shared API field/type/range validation
  src/middleware/auth.js     JWT verification and authenticated user lookup
  src/routes/                Small HTTP controllers
  src/services/              Nutrition, chat integration, offline reference replies
  src/demo.js                Synthetic in-memory fixtures
  scripts/                   Demo and lint launchers
  tests/                     Unit, real HTTP, migration, and browser tests
frontend/static/
  index.html, styles.css     Accessible shell and responsive visual system
  js/app.js                  Hash routes, navigation, cleanup, unsaved-change guard
  js/api.js, state.js         HTTP errors, session ownership, cache lifecycle
  js/data.js                 Cached requests and stale-result protection
  js/charts.js, metrics.js   Local chart loading and measurement dialogs/history
  js/pages/                 Screen modules
```

- [Architecture and design decisions](docs/architecture.md)
- [Defense walkthrough and known limits](docs/defense.md)
- [Nutrition screen](docs/images/nutrition.png), [coach screen](docs/images/coach.png), [mobile screen](docs/images/mobile.png)

SQLite operations are synchronous and deliberately small. The promise queue prevents transaction interleaving; it does not make SQLite nonblocking. Rate-limit counters and active-chat locks are process-local. JWTs live for seven days; logout clears browser state but does not revoke a stolen token server-side. The current browser session uses local storage. Production hosting needs HTTPS and an appropriate session/security review; no production deployment is included here.

MIT — see [LICENSE](LICENSE).
