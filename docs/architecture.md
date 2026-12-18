# Architecture

TREN is a single-process educational web application. One Express server serves static browser modules, a local Chart.js distribution, and a JSON API. SQLite stores accounts, measurements, and bounded chat history. There is no frontend bundler, custom ML training pipeline, or background scheduler.

## Request flow

```mermaid
flowchart LR
    Browser[Browser modules] -->|same-origin JSON + bearer token| HTTP[Express routes]
    HTTP --> Auth[JWT verification and user lookup]
    Auth --> Validation[Type, range, enum validation]
    Validation --> Nutrition[Shared nutrition service]
    Validation --> Profile[Profile and metrics controllers]
    Validation --> Chat[Chat service]
    Profile --> Queue[Database transaction queue]
    Chat --> Queue
    Queue --> SQLite[(SQLite)]
    Chat -->|explicit configured key| LLM[Optional AI provider]
    LLM -->|unavailable or empty response| Offline[Local reference responses]
    Chat --> Offline
    Nutrition --> Chat
```

`createApp` validates configuration, opens the database, and completes migration before mounting routes. Route modules do not open database connections at import time. This makes startup deterministic and allows tests to inject an isolated database and provider client.

## Data model

```mermaid
erDiagram
    users ||--o{ user_metrics : owns
    users ||--o{ chat_messages : owns
    users {
        integer id PK
        text username UK
        text email UK
        text password_hash
        real height_cm
        real weight_kg
        integer age
        text gender
        text goal
        text activity_level
        text created_at
        text updated_at
    }
    user_metrics {
        integer id PK
        integer user_id FK
        real weight_kg
        real height_cm
        real body_fat_percent
        real waist_cm
        real chest_cm
        real hips_cm
        real biceps_cm
        real thighs_cm
        text notes
        text recorded_at
    }
    chat_messages {
        integer id PK
        integer user_id FK
        text role
        text content
        text mode
        text created_at
    }
```

An authenticated user is loaded from SQLite for every protected request. A client-supplied user ID or session header never selects another user's data. SQL values use prepared-statement parameters. Column names in updates come only from the fixed validation schema.

## Database lifecycle

- `node:sqlite` removes the native-addon installation/build requirement. `.nvmrc` selects Node.js 24 LTS.
- Persistent parent directories are created before opening the connection. WAL, foreign keys, and a five-second busy timeout are enabled.
- Version 0 includes both fresh databases and the original TREN schema. One transaction creates missing tables, inspects existing user columns, adds only missing columns, creates indexes, and sets `PRAGMA user_version = 1`.
- An unsupported newer schema version fails explicitly. Migration errors roll back rather than being ignored.
- A promise queue serializes complete transactions as well as ordinary queries. Transaction callbacks use their `tx` argument; calling the queued outer `db` from inside a transaction would deadlock and must be avoided.
- Measurement creation and profile weight/height updates commit together. Deletion removes only the historical row, retaining current profile values.
- New timestamps are UTC ISO strings. Legacy SQLite UTC timestamps are normalized when returned by the metrics API.
- Chat insertion and pruning are atomic. At most 20 saved messages remain per user after a successful turn.
- Shutdown stops accepting requests, closes idle HTTP connections, drains the database queue, and closes SQLite. A ten-second deadline prevents a permanently hung shutdown.

Database calls are synchronous inside queued tasks. This is a deliberate simplicity tradeoff for a small deployment, not a claim of scalable parallel database throughput. A worker-based database adapter or another database would be a separate change if measured load justified it.

## Nutrition as a pure service

Controllers validate numeric values and enum membership before calculation. The nutrition service has no HTTP, database, or AI dependencies. It returns resting energy, TDEE, goal adjustment, target energy, rounded macros, and the actual energy represented by those macros.

The calculator, recommendations compatibility route, deterministic coach, and AI prompt context all call this service. This prevents independent copies of the calorie formula from drifting. The reference example in README is covered by tests. Negative carbohydrate plans produce a controlled `422`, not negative grams or JSON `null` values.

## Chat boundaries

The primary endpoint is `/api/chat`. `/api/recommendations/chat` mounts the same router for compatibility. The server reads profile context from the authenticated account; it ignores arbitrary `user_context` sent to chat.

With no provider, local responses are deterministic and identify themselves as offline. Missing body parameters produce a request to complete the profile, not invented default measurements. Russian greetings are matched without ASCII-only word-boundary assumptions.

A provider receives two system messages, up to 20 saved messages, and the new question. Profile context excludes account identity and credentials. A ten-second timeout, no SDK retries, bounded response text, a per-user active-request guard, and a per-user rate limit bound resource usage. Provider error payloads are not printed because they can contain sensitive request information.

AI output is advisory and not proven accurate. Passing the calculator's numbers in a prompt is a consistency aid, not a deterministic enforcement mechanism. Unit and integration tests use a provider stub; no live provider was needed for validation.

## Browser lifecycle

`app.js` owns hash navigation, route cleanup, page titles, active links, dialogs, and the unsaved-profile guard. Native hash history supports reload, Back, and Forward. Each screen gets an abort signal and a cleanup callback; charts are destroyed before their canvas is discarded.

`api.js` handles bounded fetch timeouts, JSON errors, and `401` session expiry. Session changes abort outstanding session requests and reset every account-specific cache. Public authentication failures do not clear unrelated session state.

`data.js` deduplicates loads, shares cached profile-derived plans and measurements between screens, and rejects results belonging to another session or outdated profile revision. Chart controls filter loaded records locally. When the history has unloaded pages, the UI states the chart's coverage and provides a path to load older measurements.

Chat sends can finish while the user visits another page. Their results are applied only to the same session and notified through a small event. Drafts and pending states are cleared on account change. Shared data requests can finish after navigation, but an aborted screen never repaints the new route with old content.

HTML templates escape all dynamic strings. Chat supports escaped text, line breaks, and a limited bold marker; model-supplied raw HTML is not executed. Measurement details expose all saved parameters and notes on mobile as well as desktop.

## Security and practical limits

- bcrypt password hashes; registration validates 8-character minimum and bcrypt's 72-byte input limit.
- HS256 bearer tokens with issuer, audience, and seven-day expiry checks.
- Own-user predicates for all personal rows; password hashes omitted from API responses.
- Same-origin frontend/API, CSP with local scripts, Helmet headers, JSON body-size limits, and JSON API errors.
- Authentication is limited to 15 unsuccessful attempts per 15 minutes/IP; chat to 20 requests/minute/user. Counters and active-chat locks are in memory for one process.
- Local storage is used for the browser bearer token. Logout clears local state, not server-side token validity; a revocation list and cookie/CSRF design are future production work.
- Persistent database data and `.env` are ignored by Git. Demo and test databases are isolated from real accounts.

These are implemented boundaries and known limits, not a penetration-test or production-readiness certification.
