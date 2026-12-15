# Contributing

[Configuration](docs/configuration.md) | [Operations and backups](docs/operations.md) | [Calendar and Teams](docs/integrations.md) | [API](docs/api.md) | [Releases](docs/releases.md)

## Development

Use Node.js 24.15 or later in the 24.x series, Git, and optionally Docker.
The frontend uses HTML, CSS, and vanilla JavaScript; the backend uses Node.js and
SQLite. There are no npm dependencies and no frontend build step.

```sh
npm start
npm run dev
```

`start` runs the server; `dev` restarts it when files change.
To load a local `.env` file when running Node directly:

```sh
node --env-file=.env src/server.js
```

Direct execution defaults to `PORT=3000`, `HOST=127.0.0.1`, and `DATA_DIR=./data`.
On Windows, use `npm.cmd` if PowerShell script execution is disabled.

Build and start from source with Docker:

```sh
docker compose -f compose.build.yaml up -d --build
```

For a published GHCR image, use `docker compose up -d`. Both variants use the same
data directory and service name. `compose.build.yaml` is a standalone alternative;
do not combine the two Compose files.

## Checks

```sh
npm test
npm run check:repo
docker compose -f compose.build.yaml config --quiet
docker build -t hipphipphurra:local .
node scripts/docker-smoke.mjs
```

For the optional browser smoke test, install Chrome and run `npm install --no-save --package-lock=false playwright-core@1`, then `node scripts/browser-smoke.mjs`. No browser dependency ships with the application.

Tests use fictional people, isolated databases, and simulated Teams destinations.
The Docker test checks HTTP, the calendar, license files, non-root execution, and
data persistence after restart and container recreation. It removes its test containers and volumes afterward.

`check:repo` checks current Git publication candidates, including staged contents,
for private files and known credential patterns. It also checks font licenses and
documented checksums. It does not scan previous Git history.

## Localization

Repository documentation, code comments, and server logs are in English. Application
translations are kept in `public/i18n.js` and shared by the browser and server.
Keep both dictionaries and their interpolation placeholders in sync when adding text.
Use text nodes or escape translated text before inserting user data into HTML.

On the first visit, the application chooses the first supported language from
`navigator.languages`, including regional variants such as `de-CH` and `en-US`.
English is the fallback. The header selector offers English, German, and
**Browser (automatic)**. Manual choices are stored under `hipphipphurra.language`
in local storage; automatic mode removes the override. If storage is unavailable,
the selection still works for the current visit.

Switching languages updates text, accessible labels, month names, dates, dialogs,
and error messages without resetting form entries, search, or filters. Browser
preference changes are applied while automatic mode is active.

API errors follow `Accept-Language` and include a stable `code` and, where needed,
interpolation `params`. English is used when no supported preference is supplied.
Calendar links include `?lang=en` or `?lang=de`, keeping subscription text consistent
even when a calendar client sends different language preferences. Event IDs remain
the same in both languages.

Teams reminders are sent without a browser session and default to German. Set
`TEAMS_LANGUAGE=en` for English or `de` for German for the whole channel. This does not change
the schedule: all birthday calculations and reminders use `Europe/Berlin`.

## Contributions

- Describe the change and checks performed in the pull request.
- Test changes to date calculations, calendars, delivery, migrations, and localization.
- Use fictional people in tests, examples, and screenshots.
- Keep `.env`, databases, backups, credentials, and design exports local.
  `.gitignore` does not remove files from existing Git history.
- Record third-party sources and licenses in `THIRD_PARTY_NOTICES.md`.
  Distribute font licenses unchanged.
- Contributions to project code are licensed under MIT; third-party materials keep
  their own licenses.

Vulnerability reporting and access limits: [SECURITY.md](SECURITY.md).
