# DawnPR-Sandbox

A local task management REST API for evaluating autonomous repairs by DawnPR using Omega, Tirion and SonarQube. The API uses JavaScript ES modules and Express. Each `createApp()` call in `src/app.js` owns a separate in-memory collection. Restarting the process discards all tasks.

## Run locally

Use Node.js 22.8 or newer and npm. From the repository root:

```sh
npm ci
npm start
```

`src/server.js` listens on `http://127.0.0.1:3000` by default. Set `PORT` to change the port. No database, credentials or external services are needed.

## API

| Method | Path | Success |
| --- | --- | --- |
| GET | `/tasks` | `200` array in creation order, optionally filtered by `status` and/or `priority` |
| POST | `/tasks` | `201` created task, with its path in `Location` |
| GET | `/tasks/:id` | `200` task |
| PATCH | `/tasks/:id` | `200` updated task; omitted fields keep their values |
| DELETE | `/tasks/:id` | `204` empty response |
| GET | `/stats` | `200` object with `total`, `byStatus` and `byPriority`, including zero counts |

Send a JSON object with `Content-Type: application/json` for POST and PATCH. The server assigns a read-only string `id`. Only these fields are writable:

| Field | Accepted values | Default on creation |
| --- | --- | --- |
| `title` | String, 1–120 characters after trimming | Required |
| `description` | String, up to 2,000 characters | Empty string |
| `status` | `todo`, `in_progress`, `done` | `todo` |
| `priority` | `low`, `medium`, `high` | `medium` |

PATCH requires at least one field. Invalid updates leave the task unchanged. Filters use the same values as task fields, may appear once each and must both match when combined.

```sh
curl -i http://127.0.0.1:3000/tasks -H 'Content-Type: application/json' \
  -d '{"title":"Review release notes","priority":"high"}'
curl 'http://127.0.0.1:3000/tasks?status=todo&priority=high'
curl -X PATCH http://127.0.0.1:3000/tasks/1 -H 'Content-Type: application/json' \
  -d '{"status":"done"}'
curl http://127.0.0.1:3000/stats
```

Errors use a JSON object such as `{"error":"Task not found"}`. Invalid fields, malformed JSON and invalid filters return `400`. Missing tasks and unknown routes return `404`. JSON bodies over 64 KiB return `413`; unsupported JSON encodings return `415`.

## Tests and coverage

```sh
npm test
npm run coverage
```

The HTTP integration tests use `node:test`, `node:assert/strict` and built-in `fetch`. They start servers on ephemeral loopback ports and close them after each test. No running API is required. Native Node coverage prints a source summary, writes `coverage/lcov.info` and enforces a 90% line threshold.

## Evaluation

[Evaluation fixtures](docs/evaluation-fixtures.md) maps six deliberate maintainability issues to regression tests. The goal is to simplify real application logic without changing HTTP behavior. SonarQube detection is pending independent analysis. The sandbox is intended for local evaluation, not durable or multi-user storage.

## License

[MIT](LICENSE)
