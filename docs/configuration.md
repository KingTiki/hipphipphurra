# Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `BASE_URL` | `http://localhost:3000` | Reachable address without a subpath; used in calendar and message links |
| `HTTP_PORT` | `3000` | Published Compose port |
| `BIND_ADDRESS` | `127.0.0.1` | Compose bind address |
| `TEAMS_WEBHOOK_URL` | empty | Secret HTTPS URL of the Teams workflow |
| `TEAMS_LANGUAGE` | `de` | Language of shared Teams messages: `de` or `en` |
| `IMAGE` | `ghcr.io/kingtiki/hipphipphurra:latest` | Optional image override |

Docker Compose reads `.env` automatically. After changes, run `docker compose up -d`
or, for a source build, `docker compose -f compose.build.yaml up -d --build`.
The default localhost URL follows `HTTP_PORT`. Behind a reverse
proxy, use the external HTTPS address for `BASE_URL`. Subpaths are not supported.

Direct Node execution uses `HOST=127.0.0.1`, `PORT=3000` (1-65535) and `DATA_DIR=./data`. The container listens on all interfaces internally; Compose limits host access by default.

[Back to the README](../README.md)
