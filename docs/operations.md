# Data and operation

| Environment | Database |
| --- | --- |
| Container | `/data/hipphipphurra.sqlite` |
| Compose host | `data/hipphipphurra.sqlite` in the project directory |
| Direct Node execution | `./data/hipphipphurra.sqlite`, configurable through `DATA_DIR` |

Run a single instance. When upgrading from a differently named service, stop and
remove the old container first and back up the entire data directory. Before
starting the new service, rename the previous SQLite file to `hipphipphurra.sqlite`
and any matching `-wal` and `-shm` files to use the same new base name. Do not
overwrite an existing database. If the new filename is missing at startup, the
app creates an empty database instead of opening the previous one.

Update API clients to send `X-Hipphipphurra: 1`. Calendar UIDs now end in
`@hipphipphurra`; recreate the subscription if your client shows duplicates.

Migrations run automatically at startup. Schema v3 removes historical Teams message contents while retaining attempt counts and delivery status. Existing backups may still contain personal data.

### Reminders

- The scheduler checks every minute and sends Teams messages at 08:00 on the birthday
  in `Europe/Berlin`, including weekends. Daylight saving time is taken into account.
- No birthday means no message. After starting later than 08:00, only outstanding
  messages for the current day are sent.
- Entries added after 08:00 are included if no Teams message has been sent that day.
- Failed deliveries are retried at five-minute intervals, up to three attempts per day.
  Each attempt uses the current directory. Successful deliveries remain recorded across restarts.
- Ambiguous webhook failures or a crash between delivery and confirmation can result
  in a duplicate message.
- February 29 birthdays fall on February 28 in non-leap years, including in the feed.

### Updates and backups

Update the image:

```sh
docker compose pull
docker compose up -d
```

For source installations, run `docker compose -f compose.build.yaml up -d --build`
after updating. Back up before updating; older application versions may reject
newer database schemas.

To back up, stop the application, copy the entire `data/` directory, and restart
the application. Back up `.env` separately and keep it private. Copying only the
live SQLite main file is insufficient because WAL files may be present.
When restoring, ensure write access for UID/GID 1000.

Logs: `docker compose logs -f`. For source installations, add `-f compose.build.yaml`
before each subcommand. `GET /health` checks HTTP and employee table reads, not the
external Teams connection. Logs do not include the webhook URL.

[Back to the README](../README.md)
