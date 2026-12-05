# Assurance Orchestrator

npm workspaces monorepo, plain JavaScript ES modules (no TypeScript).

| Path | Owner | Status |
| --- | --- | --- |
| `packages/shared/` | everyone (frozen Day 1 contract) | done |
| `apps/backend/src/api`, `models`, `middleware`, `server.js` | Shrish | done |
| `apps/backend/src/worker`, `worker.js`, `docker-compose.yml`, `Dockerfile` | Alok | not started |
| `apps/backend/src/adapters` | Ayushman | not started |
| `apps/frontend/` | Parth | not started |

## Run the API

```bash
npm install
cp apps/backend/.env.example apps/backend/.env   # set MONGO_URI, REDIS_URL, JWT_SECRET
npm run dev:api                                  # http://localhost:4000, docs at /api/docs
```

No Redis yet? Set `QUEUE_MODE=memory` in `.env` to run the API without a queue (runs stay QUEUED).

## Tests

```bash
npm run test:api
```

The integration tests start a throwaway MongoDB with `mongodb-memory-server` (downloads a MongoDB binary on first run), or use `MONGO_URI_TEST` if set. They are skipped if neither is available.

## API summary

| Method | Path | Role |
| --- | --- | --- |
| POST | `/api/auth/register` | public (first user becomes ADMIN) |
| POST | `/api/auth/login` | public |
| GET | `/api/auth/me` | any |
| GET/POST | `/api/projects` | any / ADMIN |
| GET/DELETE | `/api/projects/:id` | any / ADMIN |
| POST | `/api/projects/:id/targets` | ADMIN (SSRF-guarded) |
| DELETE | `/api/projects/:id/targets/:targetId` | ADMIN |
| GET/POST | `/api/runs` | any / TESTER+ADMIN (idempotent) |
| GET | `/api/runs/:id` | any |
| POST | `/api/runs/:id/cancel` | TESTER+ADMIN |

Errors always look like `{ "error": { "code": "SSRF_BLOCKED", "message": "..." } }`.

## Notes for teammates

- **Alok:** jobs are added to queue `test-runs` with name `execute-run`, `jobId = runId`, payload from `createJobPayload()`. Use `parseJobPayload(job.data)` in the consumer. `TestRun` already has `attemptToken`, `attemptCount`, `heartbeatAt`, `cancelRequested`, `startedAt`, `finishedAt`, `findings`, `error`, plus an index on `(status, heartbeatAt)` for the sweeper.
- **Ayushman:** build findings with `createNormalizedFinding()`; throw `transientError()` / `permanentError()` from `adapter.contract.js`.
- **Parth:** use `buildCreateRunRequest()` (makes the idempotency key) and poll while status is in `POLLING_STATUSES` every `POLL_INTERVAL_MS`. `POST /api/runs` returns 201 for a new run and 200 for a replay.
