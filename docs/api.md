# API

Open `/api` or `/api/docs` on your instance for Swagger UI, or import
`/api/openapi.json` into an OpenAPI 3.1 client. No CDN or online validator is used.
**Try it out sends real requests.** Use a test instance for writes. Copy the
`id` and `updatedAt` from the employee list when editing or deleting a record.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/employees` | Employees with next birthday and age calculations |
| POST | `/api/employees` | Add an employee |
| PUT / DELETE | `/api/employees/:id` | Edit / delete an employee |
| GET | `/api/config` | Calendar URL and Teams availability |
| GET / HEAD | `/calendar.ics?lang=en` | Calendar feed in English; use `de` for German |
| GET | `/health` | Health check |

All writes require `X-Hipphipphurra: 1`. POST and PUT require `Content-Type: application/json`. DELETE needs no body.
For PUT and DELETE, pass the original `updatedAt` value as `X-Expected-Updated-At` to prevent lost updates.
A changed entry returns HTTP 409 (`conflict`); a removed entry returns 404 (`deleted`).
The web UI always sends this header. Older clients without it still write unconditionally.

Example: `{ "name": "Alex Example", "day": 15, "month": 6, "year": null }`.
Send `Accept-Language: de` or `en` for localized error messages. For calendars,
an explicit supported `lang` query parameter takes precedence over the header.

[Back to the README](../README.md)
