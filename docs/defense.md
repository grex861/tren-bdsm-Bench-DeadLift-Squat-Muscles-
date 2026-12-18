# Defense walkthrough

## Prepare a repeatable demonstration

Use Node.js 24 LTS and the committed lockfile:

```bash
cd backend
npm ci --ignore-scripts
npm run check
npx playwright install chromium
npm run test:e2e
npm run demo
```

Open http://127.0.0.1:5000 and choose **«Посмотреть демо»**. The banner clearly identifies synthetic data. Restarting the process resets the in-memory database to the same measurement pattern, anchored to the current date. The numbers are illustrative fixtures, not a report of real physical progress.

No external service is needed after installation. Keep a locally installed Chromium if the demonstration venue has no network access. The normal persistent application uses a different database path and is not opened by demo mode.

## Five-minute product demonstration

1. **Overview:** show current values, the real count of stored measurements, the goal, the chart, and estimated nutrition targets. Explain that this is a planning tool, not a calorie-consumption tracker.
2. **Progress:** select another metric and a 30/90-day range. The browser filters cached records without another API request. Open **«Подробнее»** on a measurement to show every recorded field and the note, including on mobile.
3. **Record an entry:** add a plausible synthetic weight and waist value with a demo note. Show the updated history, chart, and current profile. Delete the entry and explain why the current profile is intentionally not rolled back.
4. **Nutrition:** change a scenario and select **«Рассчитать»**. Show resting energy, TDEE, the goal offset, and macros. Explain that **«Применить к профилю»** is a separate explicit save action.
5. **Coach:** ask **«Сколько калорий мне нужно?»**. In offline mode, the returned numbers use the same shared service as Nutrition. Show the mode label and reload the page to demonstrate saved own-user history.
6. **Profile and navigation:** change a field, attempt to navigate, and cancel the unsaved-change dialog. Save the field and navigate normally. Resize to a phone width to show the bottom navigation and responsive forms.

Do not call offline replies generative AI. An external model can be configured separately, but the reliable demonstration is intentionally offline.

## Technical explanation

### Why this stack

The scope is small enough for one Express process, SQLite, and browser modules. The absence of a build step makes startup and source inspection easy. Node's built-in SQLite eliminates platform-specific addon compilation. A separate service layer keeps calculations testable without HTTP or AI dependencies.

### Why results now agree

The previous code had independent nutrition implementations and omitted the deficit in one `cut` branch. There is now one pure calculation service. For the documented 80 kg / 180 cm / age 25 / male / moderate example, resting energy is 1805 kcal and TDEE is 2798 kcal. Targets are 2798, 2298, and 3298 kcal for maintenance, cut, and bulk.

The equation has a published source. The chosen activity multipliers, offsets, and macro splits are application assumptions, not a medical study carried out in this project. The tool does not account for individual clinical conditions, and its supported input range is a product rule rather than a scientific validation claim.

### How personal data is isolated

JWT verification establishes the account before any personal route runs. SQL queries select by that authenticated ID; a client cannot choose another user's ID. Histories are separate per account, and the frontend clears its cache when a session changes. Tests cover both server-side ownership and switching accounts in the browser.

### How old data survives an update

The startup migration is additive and transactional. It inspects missing columns, preserves existing records and timestamps, and records the schema version only after success. A migration test opens an old schema, upgrades it, reopens it, and checks users, notes, timestamps, and saved chat data.

### How asynchronous bugs are controlled

The database queue prevents another request from entering an open transaction. The browser uses route abort signals, cleanup callbacks, session ownership checks, and data revisions. A delayed request can populate a cache for the same account, but cannot overwrite a different page or a new user's state. The browser suite deliberately delays requests and navigates during a chat response.

### How external AI failure is handled

The external service has a bounded timeout. An error or empty response produces a labelled local fallback. Histories are bounded and per user. Tests inject a fake provider to check the request context, successful response, and failure path without making paid calls or claiming model-quality measurements.

## Evidence to show

- `npm run check`: lint, formula boundary checks, real HTTP account workflows, authorization, migration preservation, queued rollback, and demo isolation.
- `npm run test:e2e`: desktop and mobile user workflows, real charts, text escaping, cache reuse, retry, session expiry, persistent chat, and account switching.
- GitHub Actions: the same Node.js 24 checks against the committed tree.
- [Architecture](architecture.md): request flow and relational schema.
- Actual screenshots in `docs/images/`, all captured from the synthetic demo. Regenerate them with `npm run screenshots` after installing Chromium.

Only report a check as passed after actually running it. Test logs prove the tested behaviors, not clinical accuracy, unlimited scalability, or live-provider availability.

## Known limits and reasonable future work

- SQLite calls are synchronous; use measured load to decide whether workers or a different database are needed.
- Rate-limit counters and chat locks are process-local.
- Logout does not revoke an already issued bearer token; normal production work may add a revocation strategy or a cookie-based session design.
- Reference replies cover selected topics. AI output is not mathematically or clinically verified.
- There is no workout diary, meal database, physical sensor integration, or custom-trained ML model.
- Large histories are paginated; the graph clearly identifies the currently loaded subset.

These limits keep the project explainable and make a future development plan concrete.
